-- PSS Trust. Apply after the portal repair. A student awaiting a Trust ID
-- must not make the rest of the assigned staff roster unavailable.
-- Display only. Never assign an ID or alter face lookups, grants or marking.
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='15s';
DO $roster$
DECLARE
  fn regprocedure := 'public.pss_attendance_action(text,jsonb)'::regprocedure;
  old_call constant text := 'pss_face_private.attendance_student(v_row.id,v_row.trust_id,v_row.full_name,v_row.trust_branch)';
  new_call constant text := $expr$pss_face_private.attendance_student(v_row.id,CASE WHEN nullif(btrim(v_row.trust_id),'') IS NULL THEN 'ID pending' ELSE v_row.trust_id END,v_row.full_name,v_row.trust_branch)$expr$;
  original text;
  before_acl aclitem[];
  owner_id oid;
BEGIN
  SELECT pg_get_functiondef(p.oid),p.proacl,p.proowner INTO STRICT original,before_acl,owner_id
    FROM pg_proc p WHERE p.oid=fn AND p.prosecdef;
  IF has_function_privilege('anon',fn,'EXECUTE') OR has_function_privilege('authenticated',fn,'EXECUTE')
     OR NOT has_function_privilege('service_role',fn,'EXECUTE') THEN
    RAISE EXCEPTION 'Check the attendance RPC permissions before updating the roster';
  END IF;
  IF strpos(original,new_call)>0 AND strpos(original,old_call)=0 THEN RETURN; END IF;
  IF length(original)-length(replace(original,old_call,''))<>length(old_call)
     OR strpos(original,'staff-roster')=0 OR strpos(original,'v_list:=v_list||jsonb_build_array(v_profile')=0
     OR strpos(original,'pss_face_private.attendance_student(v_student.id,v_student.trust_id,v_student.full_name,v_student.trust_branch)')=0 THEN
    RAISE EXCEPTION 'Unrecognized roster code. Nothing changed';
  END IF;
  -- Keep the installed session checks and grants intact. Only the single
  -- roster serialization call gets a fallback. The history path is unchanged.
  EXECUTE replace(original,old_call,new_call);
  IF NOT EXISTS (SELECT 1 FROM pg_proc p WHERE p.oid=fn AND p.proowner=owner_id
       AND p.proacl IS NOT DISTINCT FROM before_acl AND pg_get_functiondef(p.oid)=replace(original,old_call,new_call)) THEN
    RAISE EXCEPTION 'Roster update did not verify. Rolling back';
  END IF;
END;
$roster$;
COMMIT;

SELECT s.trust_branch AS branch, count(*) AS students,
       count(*) FILTER (WHERE nullif(btrim(s.trust_id),'') IS NULL) AS pending_ids,
       count(*) FILTER (WHERE pss_face_private.attendance_student(s.id,CASE WHEN nullif(btrim(s.trust_id),'') IS NULL THEN 'ID pending' ELSE s.trust_id END,s.full_name,s.trust_branch) IS NOT NULL) AS roster_profiles
FROM public.students s GROUP BY s.trust_branch ORDER BY s.trust_branch;
