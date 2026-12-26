-- PSS Trust | Daily Attendance. Run once in the ORIGINAL project after PSS-Portal-Repair.
-- Safe to re-run. No replacement of students, face templates, users, grants or attendance.
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='45s';
DO $requirements$
BEGIN
  IF to_regclass('pss_face_private.dashboard_read_grants') IS NULL
    OR to_regprocedure('pss_face_private.actor(text)') IS NULL
    OR to_regprocedure('pss_face_private.parse_descriptor(jsonb)') IS NULL
    OR to_regprocedure('pss_face_private.consent_valid(uuid,uuid,timestamptz)') IS NULL
    OR to_regprocedure('pss_face_private.take_rate(text,uuid,integer,integer)') IS NULL
    OR to_regprocedure('pss_face_private.add_audit(uuid,uuid,uuid,text)') IS NULL THEN
    RAISE EXCEPTION 'Use the original PSS project with its existing portal and attendance security installed.';
  END IF;
  PERFORM b.name,b.latitude,b.longitude,b.radius FROM public.branches b LIMIT 0;
  PERFORM f.face_descriptor,f.pss_verification_status,f.pss_verified_enrollment_id,
    f.pss_model_version,f.pss_consent_id FROM public.attendance_faces f LIMIT 0;
END;
$requirements$;

-- The original percentage trigger inherits the caller's search_path.
-- Secure attendance RPCs intentionally have no default schema. Qualify only
-- the two legacy references, preserving the formula, owner and privileges.
DO $attendance_percentage$
DECLARE
  original text;
  corrected text;
BEGIN
  SELECT pg_catalog.pg_get_functiondef(p.oid) INTO original
    FROM pg_catalog.pg_trigger t JOIN pg_catalog.pg_proc p ON p.oid=t.tgfoid
    WHERE t.tgrelid='public.attendance'::regclass
      AND t.tgname='trg_attendance_update_percentage' AND NOT t.tgisinternal
      AND p.oid=pg_catalog.to_regprocedure('public.update_trust_attendance_percentage()')
      AND p.prorettype='pg_catalog.trigger'::regtype AND NOT p.prosecdef;
  IF original IS NULL THEN RETURN; END IF;
  corrected := regexp_replace(original, '\mFROM[[:space:]]+attendance\M', 'FROM public.attendance');
  corrected := regexp_replace(corrected, '\mUPDATE[[:space:]]+students\M', 'UPDATE public.students');
  IF corrected = original THEN RETURN; END IF;
  IF strpos(corrected, 'FROM public.attendance')=0 OR strpos(corrected, 'UPDATE public.students')=0
     OR strpos(corrected, 'trust_attendance_percentage = v_pct')=0 THEN
    RAISE EXCEPTION 'Unexpected attendance percentage trigger. Review the formula before updating.';
  END IF;
  EXECUTE corrected;
END
$attendance_percentage$;

-- Only random, short-lived references are sent to browsers. Never store probe
-- images, live descriptors, raw client addresses or GPS coordinates here.
CREATE TABLE IF NOT EXISTS pss_face_private.attendance_scans (
  ticket uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid REFERENCES pss_face_private.sessions(id) ON DELETE CASCADE,
  visitor uuid,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  branch_name text NOT NULL,
  day date NOT NULL,
  template_revision text NOT NULL,
  plan jsonb,
  started_at timestamptz,
  expires_at timestamptz NOT NULL,
  CHECK ((session_id IS NULL) <> (visitor IS NULL))
);
CREATE INDEX IF NOT EXISTS attendance_scans_expiry ON pss_face_private.attendance_scans(expires_at);
ALTER TABLE pss_face_private.attendance_scans ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON pss_face_private.attendance_scans FROM PUBLIC,anon,authenticated,service_role;

-- Use the branch that owns the student. Duplicate, unset and invalid centers
-- are configuration errors. The entire accuracy circle must fit in the fence.
CREATE OR REPLACE FUNCTION pss_face_private.attendance_location(
  p_branch text, p_location jsonb
) RETURNS text LANGUAGE plpgsql SET search_path='' AS $$
DECLARE
  lat float8; lon float8; radius_m float8; x float8; y float8;
  accuracy_m float8; age_ms float8; distance_m float8;
BEGIN
  BEGIN
    SELECT b.latitude::float8,b.longitude::float8,b.radius::float8
      INTO STRICT lat,lon,radius_m
      FROM public.branches b WHERE b.name=p_branch FOR SHARE;
  EXCEPTION WHEN no_data_found OR too_many_rows OR data_exception THEN RETURN 'no_geofence';
  END;
  IF lat IS NULL OR lon IS NULL OR radius_m IS NULL OR lat NOT BETWEEN -90 AND 90
    OR lon NOT BETWEEN -180 AND 180 OR (lat=0 AND lon=0) OR radius_m NOT BETWEEN 1 AND 5000
    THEN RETURN 'no_geofence'; END IF;
  IF p_location IS NULL THEN RETURN NULL; END IF; -- configuration check for preview only
  IF jsonb_typeof(p_location->'latitude') IS DISTINCT FROM 'number'
    OR jsonb_typeof(p_location->'longitude') IS DISTINCT FROM 'number'
    OR jsonb_typeof(p_location->'accuracy') IS DISTINCT FROM 'number'
    OR jsonb_typeof(p_location->'timestamp') IS DISTINCT FROM 'number'
    THEN RETURN 'location_invalid'; END IF;
  x:=(p_location->>'latitude')::float8;
  y:=(p_location->>'longitude')::float8;
  accuracy_m:=(p_location->>'accuracy')::float8;
  age_ms:=extract(epoch FROM clock_timestamp())*1000-(p_location->>'timestamp')::float8;
  IF x NOT BETWEEN -90 AND 90 OR y NOT BETWEEN -180 AND 180 OR age_ms NOT BETWEEN -10000 AND 45000
    OR accuracy_m<=0 OR accuracy_m>least(radius_m,100) THEN RETURN 'location_invalid'; END IF;
  distance_m:=12742000*asin(sqrt(least(1.0,
    sin(radians(x-lat)/2)^2 + cos(radians(lat))*cos(radians(x))*sin(radians(y-lon)/2)^2)));
  IF distance_m>radius_m THEN RETURN 'outside_branch'; END IF;
  IF distance_m+accuracy_m>radius_m THEN RETURN 'location_invalid'; END IF;
  RETURN NULL;
EXCEPTION WHEN data_exception THEN RETURN 'location_invalid';
END;
$$;
REVOKE ALL ON FUNCTION pss_face_private.attendance_location(text,jsonb) FROM PUBLIC,anon,authenticated,service_role;

-- Three independent captures must all match the selected registration and
-- agree with each other. Never accept a browser-provided score or match flag.
CREATE OR REPLACE FUNCTION pss_face_private.attendance_matches(
  p_reference float8[], p_samples jsonb
) RETURNS boolean LANGUAGE plpgsql SET search_path='' AS $$
DECLARE
  probe float8[]; prev float8[]; dist2 float8; i int; j int;
BEGIN
  IF p_reference IS NULL OR jsonb_typeof(p_samples) IS DISTINCT FROM 'array'
     OR jsonb_array_length(p_samples)<>3 THEN RETURN false; END IF;
  FOR i IN 0..2 LOOP
    probe:=pss_face_private.parse_descriptor(p_samples->i);
    IF probe IS NULL THEN RETURN false; END IF;
    FOR j IN -1..(i-1) LOOP
      prev:=CASE WHEN j=-1 THEN p_reference ELSE pss_face_private.parse_descriptor(p_samples->j) END;
      SELECT sum((probe[k]-prev[k])^2) INTO dist2 FROM generate_series(1,128) AS pos(k);
      IF dist2 IS NULL OR dist2<=1e-12 OR dist2>(CASE WHEN j=-1 THEN 0.50 ELSE 0.45 END)^2
        THEN RETURN false; END IF;
    END LOOP;
  END LOOP;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION pss_face_private.attendance_matches(float8[],jsonb) FROM PUBLIC,anon,authenticated,service_role;

-- Preserve previous decisions, including withdrawals. No new staff reviews.
CREATE TABLE IF NOT EXISTS pss_face_private.attendance_reviews (
  student_id uuid PRIMARY KEY REFERENCES public.students(id) ON DELETE CASCADE,
  branch_name text NOT NULL, template_revision text NOT NULL,
  reviewer uuid NOT NULL REFERENCES pss_face_private.principals(id),
  reviewed_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  valid_through date NOT NULL, guardian_confirmed boolean NOT NULL,
  withdrawn_at timestamptz
);
ALTER TABLE pss_face_private.attendance_reviews ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON pss_face_private.attendance_reviews FROM PUBLIC,anon,authenticated,service_role;

-- Freeze the existing registrations exactly once. Reruns never enroll later
-- imports, re-enable withdrawn students or bless a replaced face template.
-- The student accepts the face and location check for each visit. Guardian
-- authorization must be documented separately and is never inferred from a face.
DO $existing$
BEGIN
  IF to_regclass('pss_face_private.attendance_existing') IS NULL THEN
    CREATE TABLE pss_face_private.attendance_existing (
      student_id uuid PRIMARY KEY REFERENCES public.students(id) ON DELETE CASCADE,
      branch_name text NOT NULL,
      template_revision text NOT NULL,
      included_at timestamptz NOT NULL DEFAULT clock_timestamp(),
      guardian_until date,
      withdrawn_at timestamptz
    );
    INSERT INTO pss_face_private.attendance_existing(student_id,branch_name,template_revision)
      SELECT s.id,s.trust_branch,f.xmin::text
      FROM public.students s JOIN public.attendance_faces f ON f.student_id=s.id
      WHERE f.pss_verification_status='legacy-unverified' AND f.pss_consent_id IS NULL
        AND f.pss_verified_enrollment_id IS NULL AND nullif(btrim(s.trust_id),'') IS NOT NULL
        AND nullif(btrim(s.trust_branch),'') IS NOT NULL
        AND lower(btrim(coalesce(to_jsonb(s)->>'status',''))) IN ('','active','pending')
        AND pss_face_private.parse_descriptor(to_jsonb(f.face_descriptor)) IS NOT NULL
        AND NOT EXISTS(SELECT 1 FROM pss_face_private.attendance_reviews r WHERE r.student_id=s.id)
        AND NOT EXISTS(SELECT 1 FROM pss_face_private.consents c WHERE c.student_id=s.id
          AND (c.revoked_at IS NOT NULL OR c.expires_at<=clock_timestamp()))
        AND NOT EXISTS(SELECT 1 FROM pss_face_private.audit l WHERE l.student_id=s.id
          AND l.event IN ('attendance-review-withdrawn','consent-withdrawn'))
      FOR SHARE OF s,f;
  END IF;
END;
$existing$;
ALTER TABLE pss_face_private.attendance_existing ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON pss_face_private.attendance_existing FROM PUBLIC,anon,authenticated,service_role;

CREATE OR REPLACE FUNCTION public.pss_face_attendance(p_session_hash text,p_operation jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  action_name text:=p_operation->>'action';
  sid text:=btrim(p_operation->>'trustId');
  guest boolean:=p_session_hash IS NULL;
  caller uuid; login_id uuid; visitor_id uuid; actor_id uuid; account_expiry timestamptz;
  today date:=(clock_timestamp() AT TIME ZONE 'Asia/Kolkata')::date;
  st record; f record; t pss_face_private.attendance_scans%ROWTYPE;
  reference_face float8[]; eligible boolean:=false; legacy boolean:=false;
  need_guardian boolean; problem text; existing_status text;
  plan_out jsonb; new_id uuid; initials text; outcome text:='recorded';
BEGIN
  IF action_name IS NULL OR action_name NOT IN
    ('face-preview','face-withdraw','face-start','face-complete')
    OR sid IS NULL OR length(sid) NOT BETWEEN 1 AND 80 THEN
    RETURN pss_face_private.denied('invalid_request');
  END IF;
  IF guest THEN
    IF action_name='face-withdraw' THEN RETURN pss_face_private.denied('forbidden'); END IF;
    visitor_id:=(p_operation->>'visitor')::uuid;
    caller:=(p_operation->>'source')::uuid;
    IF visitor_id IS NULL OR caller IS NULL THEN RETURN pss_face_private.denied('unauthenticated'); END IF;
    IF NOT pss_face_private.take_rate('attendance-visitor-'||action_name,visitor_id,12,60)
       OR NOT pss_face_private.take_rate('attendance-network-'||action_name,caller,90,60) THEN
      RETURN pss_face_private.denied('rate_limited');
    END IF;
  ELSE
    SELECT a.session_id,a.principal_id,a.expires_at INTO login_id,actor_id,account_expiry
      FROM pss_face_private.actor(p_session_hash) a WHERE a.kind='staff';
    IF NOT FOUND THEN RETURN pss_face_private.denied('unauthenticated'); END IF;
    IF NOT pss_face_private.take_rate('staff-'||action_name,actor_id,60,60) THEN
      RETURN pss_face_private.denied('rate_limited');
    END IF;
  END IF;

  DELETE FROM pss_face_private.attendance_scans WHERE expires_at<=clock_timestamp();
  BEGIN
    SELECT s.id,s.trust_branch,s.full_name,s.dob,lower(btrim(coalesce(to_jsonb(s)->>'status',''))) AS student_status INTO STRICT st
      FROM public.students s WHERE lower(btrim(s.trust_id))=lower(sid) FOR UPDATE;
  EXCEPTION WHEN no_data_found OR too_many_rows THEN RETURN pss_face_private.denied('student_unavailable');
  END;
  -- In this portal 'Pending' means the student has not used a portal login.
  IF st.student_status NOT IN ('','active','pending')
     OR nullif(btrim(st.full_name),'') IS NULL OR nullif(btrim(st.trust_branch),'') IS NULL THEN
    RETURN pss_face_private.denied('student_unavailable');
  END IF;
  IF NOT guest THEN
    -- Face-only authorization: assigned branch plus explicit current dashboard
    -- approval. A view grant by itself never permits attendance or withdrawal.
    PERFORM 1 FROM pss_face_private.auth_accounts a
      JOIN pss_face_private.principals p ON p.id=a.principal_id
      JOIN pss_face_private.dashboard_read_grants d USING (principal_id,account_version)
      JOIN pss_face_private.attendance_branch_grants g ON g.principal_id=a.principal_id AND g.branch_name=d.branch_name
      JOIN auth.users u ON p.auth_subject='supabase:'||u.id::text
      WHERE a.principal_id=actor_id AND d.branch_name=st.trust_branch AND g.can_view
        AND a.enabled AND p.enabled AND p.kind='staff'
        AND lower(btrim(u.email))=a.email AND u.email_confirmed_at IS NOT NULL AND u.deleted_at IS NULL
        AND (u.banned_until IS NULL OR u.banned_until<=clock_timestamp())
        AND (a.dashboard_role='chairman' OR (a.dashboard_role IN ('super_incharge','branch_incharge')
          AND EXISTS(SELECT 1 FROM public.incharges i CROSS JOIN LATERAL
            regexp_split_to_table(i.branch::text,',') AS parts(name)
            WHERE i.id=u.id AND lower(btrim(i.email))=a.email AND i.role=a.dashboard_role
              AND btrim(parts.name)=st.trust_branch FOR SHARE OF i)))
      FOR SHARE OF a,p,d,g,u;
    IF NOT FOUND THEN RETURN pss_face_private.denied('student_unavailable'); END IF;
  END IF;

  IF action_name<>'face-preview' THEN
    -- A ticket identifies one student, browser/session, branch, day and exact
    -- template revision. Consume before processing a completion or withdrawal.
    DELETE FROM pss_face_private.attendance_scans s
      WHERE s.ticket=(p_operation->>'ticket')::uuid
        AND s.session_id IS NOT DISTINCT FROM login_id AND s.visitor IS NOT DISTINCT FROM visitor_id
      RETURNING s.* INTO t;
    IF NOT FOUND OR t.student_id<>st.id OR t.branch_name<>st.trust_branch OR t.day<>today
       OR t.expires_at<=clock_timestamp() OR ((action_name='face-complete')<>(t.started_at IS NOT NULL))
      THEN RETURN pss_face_private.denied('scan_expired'); END IF;
  END IF;

  need_guardian:=st.dob IS NULL OR st.dob>(today-interval '18 years')::date;
  SELECT af.pss_verification_status,af.pss_consent_id,af.pss_verified_enrollment_id,af.pss_model_version,
        af.xmin::text AS revision,af.face_descriptor INTO f
    FROM public.attendance_faces af WHERE af.student_id=st.id FOR SHARE;
  IF FOUND THEN
    reference_face:=pss_face_private.parse_descriptor(to_jsonb(f.face_descriptor));
  END IF;
  IF action_name<>'face-preview' AND t.template_revision IS DISTINCT FROM f.revision THEN
    RETURN pss_face_private.denied('scan_expired');
  END IF;
  IF reference_face IS NULL THEN problem:='not_registered';
  ELSIF f.pss_verification_status='approved' THEN
    IF f.pss_model_version IS DISTINCT FROM 'face-api-js-0.22.2-ssd-mobilenetv1-landmark68-recognition'
      OR NOT pss_face_private.consent_valid(f.pss_consent_id,st.id,clock_timestamp())
      OR NOT EXISTS(SELECT 1 FROM pss_face_private.enrollments e WHERE e.id=f.pss_verified_enrollment_id
          AND e.student_id=st.id AND e.status='registered' AND e.consent_id=f.pss_consent_id FOR SHARE)
      THEN problem:='consent_required'; END IF;
  ELSIF f.pss_verification_status='legacy-unverified' AND f.pss_consent_id IS NULL
      AND f.pss_verified_enrollment_id IS NULL
      AND NOT EXISTS(SELECT 1 FROM pss_face_private.consents c WHERE c.student_id=st.id
           AND (c.revoked_at IS NOT NULL OR c.expires_at<=clock_timestamp()))
      AND NOT EXISTS(SELECT 1 FROM pss_face_private.audit l WHERE l.student_id=st.id
          AND l.event IN ('consent-withdrawn','attendance-review-withdrawn'))
    THEN
    legacy:=true;
    -- A historical decision takes precedence. A new access record is never
    -- created by previewing, matching a face or supplying a client flag.
    SELECT true INTO eligible FROM pss_face_private.attendance_reviews r
      WHERE r.student_id=st.id AND r.template_revision=f.revision AND r.branch_name=st.trust_branch
      AND r.valid_through>=today AND r.withdrawn_at IS NULL AND (NOT need_guardian OR r.guardian_confirmed)
      FOR SHARE;
    IF NOT FOUND AND NOT EXISTS(SELECT 1 FROM pss_face_private.attendance_reviews r WHERE r.student_id=st.id) THEN
      SELECT true INTO eligible FROM pss_face_private.attendance_existing x
        WHERE x.student_id=st.id AND x.branch_name=st.trust_branch AND x.template_revision=f.revision
        AND x.withdrawn_at IS NULL AND (NOT need_guardian OR x.guardian_until>=today OR EXISTS(
          SELECT 1 FROM pss_face_private.consents c WHERE c.student_id=st.id AND c.guardian_verified
            AND pss_face_private.consent_valid(c.id,st.id,clock_timestamp())))
        FOR SHARE OF x;
    END IF;
    eligible:=coalesce(eligible,false);
    IF NOT eligible THEN problem:='consent_required'; END IF;
  ELSE problem:='consent_required';
  END IF;

  IF action_name='face-withdraw' THEN
    IF NOT legacy OR NOT eligible THEN RETURN pss_face_private.denied('invalid_state'); END IF;
    UPDATE pss_face_private.attendance_existing SET withdrawn_at=clock_timestamp()
      WHERE student_id=st.id AND withdrawn_at IS NULL;
    UPDATE pss_face_private.attendance_reviews SET withdrawn_at=clock_timestamp()
      WHERE student_id=st.id AND withdrawn_at IS NULL;
    DELETE FROM pss_face_private.attendance_scans WHERE student_id=st.id;
    PERFORM pss_face_private.add_audit(actor_id,st.id,NULL,'attendance-review-withdrawn');
    RETURN jsonb_build_object('ok',true,'withdrawn',true);
  END IF;
  IF guest AND problem IS NOT NULL THEN RETURN pss_face_private.denied('student_unavailable'); END IF;
  IF action_name='face-preview' THEN
    problem:=coalesce(problem,pss_face_private.attendance_location(st.trust_branch,NULL));
    IF NOT guest THEN
      SELECT a.status INTO existing_status FROM public.attendance a WHERE a.student_id=st.id AND a.date=today;
      IF existing_status IS NOT NULL AND problem IS NULL THEN problem:='existing_record'; END IF;
    END IF;
    SELECT string_agg(upper(left(w,1)),'' ORDER BY n) INTO initials
      FROM regexp_split_to_table(btrim(st.full_name),'[[:space:]]+') WITH ORDINALITY AS parts(w,n) WHERE n<=3;
    INSERT INTO pss_face_private.attendance_scans(session_id,visitor,student_id,branch_name,day,template_revision,expires_at)
      VALUES(login_id,visitor_id,st.id,st.trust_branch,today,coalesce(f.revision,''),clock_timestamp()+interval '5 minutes')
      RETURNING ticket INTO new_id;
    IF guest THEN
      RETURN jsonb_build_object('ok',true,'displayName',initials,'ticket',new_id,'block',problem);
    END IF;
    RETURN jsonb_build_object('ok',true,'displayName',st.full_name,'branchName',st.trust_branch,
      'ticket',new_id,'block',problem,'legacy',legacy,'canWithdraw',legacy AND eligible);
  END IF;
  IF problem IS NOT NULL THEN RETURN pss_face_private.denied(problem); END IF;
  IF p_operation->'location' IS NULL THEN RETURN pss_face_private.denied('location_invalid'); END IF;
  problem:=pss_face_private.attendance_location(st.trust_branch,p_operation->'location');
  IF problem IS NOT NULL THEN RETURN pss_face_private.denied(problem); END IF;

  IF action_name='face-start' THEN
    IF p_operation->'consent' IS DISTINCT FROM 'true'::jsonb THEN RETURN pss_face_private.denied('consent_required'); END IF;
    IF NOT pss_face_private.take_rate('attendance-scan-start',st.id,8,300) THEN
      RETURN pss_face_private.denied('rate_limited');
    END IF;
    -- Bind the exact plan to the scan. Existing clients and open tickets
    -- retain their original plan until the attendance page is refreshed.
    IF p_operation->>'captureMode'='blink-v1' THEN
      plan_out:='["blink"]'::jsonb;
    ELSE
      SELECT jsonb_agg(step ORDER BY random()) INTO plan_out FROM unnest(
        (CASE WHEN p_operation->>'captureMode'='quick-v1' THEN ARRAY['blink']
              ELSE ARRAY['blink','move-closer'] END) ||
        ARRAY[CASE WHEN random()<0.5 THEN 'turn-left' ELSE 'turn-right' END]) AS steps(step);
    END IF;
    INSERT INTO pss_face_private.attendance_scans(session_id,visitor,student_id,branch_name,day,template_revision,plan,started_at,expires_at)
      VALUES(login_id,visitor_id,st.id,st.trust_branch,today,f.revision,plan_out,clock_timestamp(),clock_timestamp()+interval '3 minutes')
      RETURNING ticket INTO new_id;
    RETURN jsonb_build_object('ok',true,'ticket',new_id,'plan',plan_out);
  END IF;

  IF t.started_at>clock_timestamp()-interval '2 seconds' OR t.plan IS NULL OR t.plan IS DISTINCT FROM p_operation->'plan'
    THEN RETURN pss_face_private.denied('scan_expired'); END IF;
  IF NOT pss_face_private.attendance_matches(reference_face,p_operation->'samples') THEN
    RETURN pss_face_private.denied('no_match');
  END IF;
  IF today<>(clock_timestamp() AT TIME ZONE 'Asia/Kolkata')::date OR t.expires_at<=clock_timestamp()
     OR (NOT guest AND account_expiry<=clock_timestamp()) THEN
    RETURN pss_face_private.denied('scan_expired');
  END IF;
  INSERT INTO public.attendance(id,student_id,date,status,method)
    VALUES(gen_random_uuid(),st.id,today,'present','face_geofence')
    ON CONFLICT(student_id,date) DO NOTHING;
  IF NOT FOUND THEN
    IF NOT EXISTS(SELECT 1 FROM public.attendance a WHERE a.student_id=st.id AND a.date=today AND a.status='present')
      THEN RETURN pss_face_private.denied('existing_record'); END IF;
    outcome:='already-present';
  ELSE
    IF NOT guest THEN
      INSERT INTO pss_face_private.attendance_audit(actor_id,student_id,attendance_date,event)
        VALUES(actor_id,st.id,today,'staff-present');
    END IF;
    PERFORM pss_face_private.add_audit(actor_id,st.id,NULL,CASE WHEN guest THEN 'self-face-present' ELSE 'staff-face-present' END);
  END IF;
  RETURN jsonb_build_object('ok',true,'date',today,'fullName',st.full_name,'status','present','outcome',outcome);
END;
$$;
REVOKE ALL ON FUNCTION public.pss_face_attendance(text,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.pss_face_attendance(text,jsonb) TO service_role;
NOTIFY pgrst,'reload schema';
COMMIT;

-- Only aggregate setup information. No student IDs, names, locations or templates.
SELECT s.trust_branch AS branch,
  CASE WHEN pss_face_private.attendance_location(s.trust_branch,NULL) IS NULL THEN 'configured' ELSE 'check coordinates and radius' END AS geofence,
  count(*) AS students,
  count(*) FILTER(WHERE f.pss_verification_status='legacy-unverified') AS older_registrations,
  count(*) FILTER(WHERE f.pss_verification_status='approved') AS approved_registrations,
  count(*) FILTER(WHERE f.student_id IS NULL) AS missing_registration
FROM public.students s LEFT JOIN public.attendance_faces f ON f.student_id=s.id
GROUP BY s.trust_branch ORDER BY s.trust_branch;
