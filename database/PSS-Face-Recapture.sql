-- Apply after PSS-Student-Signup.sql and the portal and attendance migrations. No browser table grants.
BEGIN;
CREATE OR REPLACE FUNCTION public.pss_recapture_face(p_session_hash text, p_operation jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  actor_id uuid;
  previous_image text;
  student public.students%ROWTYPE;
  sample public.attendance_faces%ROWTYPE;
  payload jsonb := p_operation->'data';
BEGIN
  SELECT principal_id INTO actor_id FROM pss_face_private.actor(p_session_hash) WHERE kind='staff';
  IF actor_id IS NULL THEN RETURN jsonb_build_object('ok',false,'code','forbidden'); END IF;
  IF coalesce(p_operation->>'action','') NOT IN ('recapture-face','prepare-photo')
     OR payload->'consent' IS DISTINCT FROM 'true'::jsonb
     OR jsonb_typeof(payload->'descriptor') IS DISTINCT FROM 'array'
     OR pss_face_private.parse_descriptor(payload->'descriptor') IS NULL THEN
    RETURN jsonb_build_object('ok',false,'code','bad-request');
  END IF;
  SELECT * INTO student FROM public.students WHERE id=(payload->>'id')::uuid FOR UPDATE;
  IF NOT FOUND OR lower(btrim(coalesce(student.status::text,''))) NOT IN ('','pending','active') THEN
    RETURN jsonb_build_object('ok',false,'code','forbidden');
  END IF;
  PERFORM 1 FROM pss_face_private.auth_accounts a
    JOIN pss_face_private.principals p ON p.id=a.principal_id
    JOIN pss_face_private.dashboard_read_grants d ON d.principal_id=a.principal_id AND d.account_version=a.account_version
    JOIN pss_face_private.attendance_branch_grants g ON g.principal_id=a.principal_id AND g.branch_name=d.branch_name
    WHERE a.principal_id=actor_id AND a.enabled AND p.enabled AND g.can_view AND d.branch_name=student.trust_branch
      AND pss_face_private.auth_identity_valid(p.auth_subject,p.kind,p.student_id,a.dashboard_role,a.email)
      AND (a.dashboard_role='chairman' OR (a.dashboard_role IN ('super_incharge','branch_incharge')
        AND EXISTS(SELECT 1 FROM public.incharges i CROSS JOIN LATERAL
          regexp_split_to_table(i.branch::text,',') AS parts(name)
          WHERE 'supabase:'||i.id::text=p.auth_subject AND lower(btrim(i.email))=a.email AND i.role=a.dashboard_role
            AND btrim(parts.name)=student.trust_branch FOR SHARE OF i)))
    FOR SHARE OF a,p,d,g;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'code','forbidden'); END IF;
  IF NOT pss_face_private.take_rate('face-recapture',actor_id,30,300) THEN
    RETURN jsonb_build_object('ok',false,'code','rate-limited');
  END IF;
  IF p_operation->>'action'='prepare-photo' THEN
    RETURN jsonb_build_object('ok',true,'photoReady',true);
  END IF;
  IF nullif(p_operation->>'imageUrl','') IS NULL THEN
    RETURN jsonb_build_object('ok',false,'code','bad-request','reason','face');
  END IF;
  SELECT image_url INTO previous_image FROM public.attendance_faces WHERE student_id=student.id FOR UPDATE;
  sample := jsonb_populate_record(NULL::public.attendance_faces,
    jsonb_build_object('face_descriptor',payload->'descriptor'));
  -- No previous approval or live attendance ticket may authorize a replacement template.
  INSERT INTO public.attendance_faces(student_id,face_descriptor,image_url)
    VALUES(student.id,sample.face_descriptor,p_operation->>'imageUrl')
    ON CONFLICT(student_id) DO UPDATE SET face_descriptor=excluded.face_descriptor,
      image_url=excluded.image_url,pss_verification_status=DEFAULT,pss_verified_enrollment_id=NULL,
      pss_consent_id=NULL,pss_model_version=DEFAULT;
  DELETE FROM pss_face_private.attendance_scans WHERE student_id=student.id;
  RETURN jsonb_build_object('ok',true,'previousImageUrl',previous_image);
END;
$$;
REVOKE ALL ON FUNCTION public.pss_recapture_face(text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.pss_recapture_face(text,jsonb) TO service_role;
NOTIFY pgrst,'reload schema';
COMMIT;
