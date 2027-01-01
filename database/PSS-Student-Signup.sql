-- Apply once to the existing PSS portal. Reapplying preserves the current code.
BEGIN;
-- Private server-managed photos, separate from any older public face bucket.
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
VALUES('student-face-photos','student-face-photos',false,524288,ARRAY['image/jpeg'])
ON CONFLICT(id) DO UPDATE SET public=false;
DROP POLICY IF EXISTS pss_face_photos_server_only ON storage.objects;
CREATE POLICY pss_face_photos_server_only ON storage.objects AS RESTRICTIVE FOR ALL TO anon, authenticated
  USING(bucket_id<>'student-face-photos') WITH CHECK(bucket_id<>'student-face-photos');

CREATE TABLE IF NOT EXISTS pss_face_private.registration_code (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  issuer uuid NOT NULL, account_version uuid NOT NULL,
  nonce uuid NOT NULL, proof text NOT NULL CHECK (proof ~ '^[a-f0-9]{64}$'),
  expires_at timestamptz NOT NULL
);
ALTER TABLE pss_face_private.registration_code ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON pss_face_private.registration_code FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.pss_student_signup(p_session_hash text, p_operation jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  act text := p_operation->>'action';
  manager record;
  token pss_face_private.registration_code%ROWTYPE;
  st public.students%ROWTYPE;
  prefix text;
  serial_no bigint;
  new_id text;
  student_uuid uuid;
  face public.attendance_faces%ROWTYPE;
BEGIN
  IF act='branches' THEN
    RETURN jsonb_build_object('ok',true,'branches',(
      SELECT coalesce(jsonb_agg(DISTINCT b.name ORDER BY b.name),'[]'::jsonb)
      FROM public.branches b WHERE nullif(btrim(b.name),'') IS NOT NULL
    ));
  END IF;

  IF act IN ('generate','current') THEN
    SELECT a.principal_id,a.account_version INTO manager
    FROM pss_face_private.actor(p_session_hash) u
    JOIN pss_face_private.auth_accounts a ON a.principal_id=u.principal_id
    WHERE u.kind='staff' AND a.enabled AND a.dashboard_role='chairman';
    IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'reason','forbidden'); END IF;
    IF act='generate' THEN
      IF NOT pss_face_private.take_rate('signup-generate',manager.principal_id,10,600)
        THEN RETURN jsonb_build_object('ok',false,'reason','limited'); END IF;
      INSERT INTO pss_face_private.registration_code(issuer,account_version,nonce,proof,expires_at)
      VALUES (manager.principal_id,manager.account_version,(p_operation->>'nonce')::uuid,
        p_operation->>'proof',clock_timestamp()+interval '1 hour')
      ON CONFLICT (singleton) DO UPDATE SET issuer=excluded.issuer,account_version=excluded.account_version,
        nonce=excluded.nonce,proof=excluded.proof,expires_at=excluded.expires_at
      RETURNING * INTO token;
    ELSE
      SELECT * INTO token FROM pss_face_private.registration_code
      WHERE singleton AND issuer=manager.principal_id AND account_version=manager.account_version
        AND expires_at>clock_timestamp();
    END IF;
    RETURN jsonb_build_object('ok',true,'nonce',token.nonce,'proof',token.proof,'expiresAt',token.expires_at);
  END IF;

  IF act IS NULL OR act NOT IN ('verify','register','prepare-photo') OR p_operation->>'source' IS NULL
     OR jsonb_typeof(p_operation->'student') IS DISTINCT FROM 'object'
    THEN RETURN jsonb_build_object('ok',false,'reason','invalid'); END IF;
  IF NOT pss_face_private.take_rate('signup-network',(p_operation->>'source')::uuid,20,300)
    OR NOT pss_face_private.take_rate('signup-total','ea0d7301-7894-4228-91b3-1378bb9cca19'::uuid,100,300)
    THEN RETURN jsonb_build_object('ok',false,'reason','limited'); END IF;

  -- Serialize registration and rotation, including duplicate checks and ID allocation.
  SELECT * INTO token FROM pss_face_private.registration_code WHERE singleton FOR UPDATE;
  IF NOT FOUND OR token.expires_at<=clock_timestamp() OR token.proof IS DISTINCT FROM (p_operation->>'proof')
    THEN RETURN jsonb_build_object('ok',false,'reason','code'); END IF;
  PERFORM 1 FROM pss_face_private.auth_accounts a
    JOIN pss_face_private.principals p ON p.id=a.principal_id
    WHERE a.principal_id=token.issuer AND a.account_version=token.account_version
      AND a.enabled AND p.enabled AND a.dashboard_role='chairman' AND p.kind='staff'
      AND pss_face_private.auth_identity_valid(p.auth_subject,p.kind,p.student_id,a.dashboard_role,a.email)
    FOR SHARE OF a,p;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'reason','code'); END IF;

  st := jsonb_populate_record(NULL::public.students,p_operation->'student');
  IF NOT EXISTS (SELECT 1 FROM public.branches b WHERE b.name=st.trust_branch)
    THEN RETURN jsonb_build_object('ok',false,'reason','branch'); END IF;
  IF EXISTS (SELECT 1 FROM public.students s WHERE lower(btrim(s.email))=st.email OR
    (lower(btrim(s.full_name))=lower(st.full_name) AND s.dob=st.dob AND
      (s.father_mobile=st.father_mobile OR s.mother_mobile=st.mother_mobile)))
    THEN RETURN jsonb_build_object('ok',false,'reason','duplicate'); END IF;

  -- Check the code again at final submission. Preview never creates a student.
  IF act='verify' THEN
    RETURN jsonb_build_object('ok',true,'verified',true);
  END IF;
  IF act='prepare-photo' OR st.class_standard IS DISTINCT FROM '10th' OR p_operation ? 'descriptor' THEN
    IF p_operation->'consent' IS DISTINCT FROM 'true'::jsonb
       OR jsonb_typeof(p_operation->'descriptor') IS DISTINCT FROM 'array'
       OR pss_face_private.parse_descriptor(p_operation->'descriptor') IS NULL THEN
      RETURN jsonb_build_object('ok',false,'reason','face');
    END IF;
    IF p_operation->>'action'='prepare-photo' THEN
      RETURN jsonb_build_object('ok',true,'photoReady',true);
    END IF;
    IF nullif(p_operation->>'imageUrl','') IS NULL THEN
      RETURN jsonb_build_object('ok',false,'code','bad-request','reason','face');
    END IF;
    face := jsonb_populate_record(NULL::public.attendance_faces,
      jsonb_build_object('face_descriptor',p_operation->'descriptor'));
  END IF;

  IF st.class_standard<>'10th' THEN
    prefix := st.year_of_joining::text||'-'||st.trust_branch||'-';
    SELECT coalesce(max(substring(s.trust_id FROM length(prefix)+1)::bigint),0)+1 INTO serial_no
    FROM public.students s WHERE lower(left(s.trust_id,length(prefix)))=lower(prefix)
      AND substring(s.trust_id FROM length(prefix)+1) ~ '^[0-9]{1,12}$';
    new_id := prefix||lpad(serial_no::text,greatest(3,length(serial_no::text)),'0');
  END IF;

  -- A shared code creates only a pending record. Portal access requires separate approval.
  INSERT INTO public.students(id,trust_id,status,full_name,father_name,mother_name,dob,gender,
    mobile_number,father_mobile,mother_mobile,email,address,trust_branch,father_occupation,
    mother_occupation,"cast",class_standard,ssc_school,ssc_board,ssc_year,ssc_percentage,
    course_type,college_name,branch,year_of_joining,pin_number,diploma_percentage,btech_college,
    btech_year,btech_branch,btech_pin,university_name)
  VALUES (gen_random_uuid(),new_id,'Pending',st.full_name,st.father_name,st.mother_name,st.dob,st.gender,
    st.mobile_number,st.father_mobile,st.mother_mobile,st.email,st.address,st.trust_branch,st.father_occupation,
    st.mother_occupation,st."cast",st.class_standard,st.ssc_school,st.ssc_board,st.ssc_year,st.ssc_percentage,
    st.course_type,st.college_name,st.branch,st.year_of_joining,st.pin_number,st.diploma_percentage,st.btech_college,
    st.btech_year,st.btech_branch,st.btech_pin,st.university_name)
  RETURNING id INTO student_uuid;
  -- Only attach to this new student. Leave attendance approval to the existing review process.
  IF face.face_descriptor IS NOT NULL THEN
    INSERT INTO public.attendance_faces(student_id,face_descriptor,image_url)
    VALUES (student_uuid,face.face_descriptor,p_operation->>'imageUrl');
  END IF;
  RETURN jsonb_build_object('ok',true,'trustId',new_id,'faceSaved',face.face_descriptor IS NOT NULL);
END;
$$;
REVOKE ALL ON FUNCTION public.pss_student_signup(text,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.pss_student_signup(text,jsonb) TO service_role;
NOTIFY pgrst,'reload schema';
COMMIT;
