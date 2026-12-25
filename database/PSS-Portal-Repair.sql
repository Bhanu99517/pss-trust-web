-- PSS Trust | Repair login and dashboards on the ORIGINAL secured project.
-- Run this entire file in ONE new Supabase SQL Editor query as the project owner.
-- Applies to an existing PSS security schema. No database reset or import.
-- This transaction preserves users, OTP/session history, students, attendance,
-- face records, applications and stored files. It makes the documents bucket private.
-- Restores missing API entry points without overwriting installed auth/attendance RPCs.
-- Does not grant new staff roles, assign branches or enable suspended accounts.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '90s';
DO $guard$
DECLARE missing text;
BEGIN
  IF to_regnamespace('pss_face_private') IS NULL THEN
    RAISE EXCEPTION 'Missing pss_face_private. Open the original secured pss-trust project. No changes made.';
  END IF;
  SELECT string_agg(item, ', ' ORDER BY item) INTO missing
  FROM unnest(ARRAY['pss_face_private.principals','pss_face_private.sessions',
    'pss_face_private.auth_accounts','pss_face_private.auth_pending','pss_face_private.auth_rate_windows',
    'pss_face_private.attendance_branch_grants','pss_face_private.attendance_audit',
    'public.students','public.applications','public.attendance','public.attendance_faces',
    'public.branches','public.notices','public.incharges','auth.users','storage.buckets','storage.objects']) item
  WHERE to_regclass(item) IS NULL;
  IF missing IS NOT NULL THEN RAISE EXCEPTION 'Missing original tables: %',missing; END IF;
  SELECT string_agg(item, ', ' ORDER BY item) INTO missing
  FROM unnest(ARRAY['pss_face_private.actor(text)','pss_face_private.auth_identity_valid(text,text,uuid,text,text)',
    'pss_face_private.auth_session_receipt(text)','pss_face_private.auth_valid_email(text)',
    'pss_face_private.provision_auth_account(text,text,text,uuid)',
    'pss_face_private.attendance_set_branch_grant(uuid,text,boolean,boolean)',
    'pss_face_private.take_rate(text,uuid,integer,integer)',
    'public.pss_face_issue_session(text,text,integer)']) item
  WHERE to_regprocedure(item) IS NULL;
  IF missing IS NOT NULL THEN RAISE EXCEPTION 'Missing private login dependencies: %',missing; END IF;
  IF EXISTS (
    SELECT 1 FROM pg_class c JOIN pg_namespace n ON c.relnamespace=n.oid
    WHERE n.nspname='public' AND c.relname IN
      ('students','attendance','attendance_faces','applications','branches','incharges','notices','otp_codes','signup_codes')
      AND (NOT c.relrowsecurity
           OR has_table_privilege('anon',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
           OR has_table_privilege('authenticated',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
           OR has_any_column_privilege('anon',c.oid,'SELECT,INSERT,UPDATE')
           OR has_any_column_privilege('authenticated',c.oid,'SELECT,INSERT,UPDATE'))
  ) THEN RAISE EXCEPTION 'Unsafe existing direct table access; stop and examine the grants.'; END IF;
  IF (SELECT count(*) FROM pg_class c JOIN pg_namespace n ON c.relnamespace=n.oid
     WHERE n.nspname='public' AND c.relname IN
       ('students','attendance','attendance_faces','applications','branches','incharges','notices','otp_codes','signup_codes')
       AND c.relkind IN ('r','p'))<>9 THEN
     RAISE EXCEPTION 'Unexpected original database schema; stop.';
  END IF;
END;
$guard$;


DO $restore$
BEGIN
  IF to_regprocedure('public.pss_auth_action(jsonb)') IS NULL THEN
    EXECUTE $ddl$
CREATE FUNCTION public.pss_auth_action(p_operation jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    v_action text; v_mode text;
    v_email text; v_email_key text; v_ip_key text;
    v_auth_subject text; v_pending_hash text; v_otp_hash text;
    v_session_hash text; v_old_session_hash text; v_replace_hash text;
    v_now timestamptz; v_pending_expiry timestamptz; v_otp_expiry timestamptz;
    v_account record; v_challenge pss_face_private.auth_pending%ROWTYPE;
    v_principal_id uuid; v_version uuid; v_recipient text;
    v_attempts integer; v_issued jsonb; v_receipt jsonb;
BEGIN
    IF p_operation IS NULL OR jsonb_typeof(p_operation) IS DISTINCT FROM 'object' THEN
        RETURN pss_face_private.denied('invalid_state');
    END IF;
    v_action := p_operation->>'action';
    IF v_action IS NULL OR v_action NOT IN (
        'preflight-login','begin-login','resend-login','verify-login',
        'session','cancel-login','logout'
    ) THEN RETURN pss_face_private.denied('invalid_state'); END IF;

    -- No session token or digest is disclosed by these responses.
    IF v_action='session' THEN
        RETURN pss_face_private.auth_session_receipt(p_operation->>'sessionHash');
    END IF;
    IF v_action='cancel-login' THEN
        v_pending_hash := p_operation->>'pendingHash';
        IF pss_face_private.auth_valid_hash(v_pending_hash) THEN
            PERFORM pss_face_private.auth_close_pending(v_pending_hash,'cancelled');
        END IF;
        RETURN jsonb_build_object('ok',true);
    END IF;
    IF v_action='logout' THEN
        v_pending_hash := p_operation->>'pendingHash';
        v_session_hash := p_operation->>'sessionHash';
        IF pss_face_private.auth_valid_hash(v_pending_hash) THEN
            PERFORM pss_face_private.auth_close_pending(v_pending_hash,'cancelled');
        END IF;
        IF pss_face_private.auth_valid_hash(v_session_hash) THEN
            UPDATE pss_face_private.sessions SET revoked_at=clock_timestamp()
                WHERE session_hash=v_session_hash AND revoked_at IS NULL;
        END IF;
        RETURN jsonb_build_object('ok',true);
    END IF;

    v_ip_key := p_operation->>'ipKey';
    IF NOT pss_face_private.auth_valid_hash(v_ip_key) THEN
        RETURN pss_face_private.denied('invalid_state');
    END IF;

    IF v_action IN ('preflight-login','begin-login') THEN
        v_mode := p_operation->>'mode';
        v_email_key := p_operation->>'emailKey';
        IF v_mode IS NULL OR v_mode NOT IN ('staff-password','student-email')
           OR NOT pss_face_private.auth_valid_hash(v_email_key) THEN
            RETURN pss_face_private.denied('invalid_state');
        END IF;
    END IF;

    IF v_action='preflight-login' THEN
        -- Count failed password attempts BEFORE Supabase password auth.
        IF NOT pss_face_private.auth_allow_start(v_email_key,v_ip_key) THEN
            RETURN pss_face_private.denied('rate_limited');
        END IF;
        RETURN jsonb_build_object('ok',true);
    END IF;

    v_pending_hash := p_operation->>'pendingHash';
    v_otp_hash := p_operation->>'otpHash';
    IF NOT pss_face_private.auth_valid_hash(v_pending_hash)
       OR NOT pss_face_private.auth_valid_hash(v_otp_hash) THEN
        RETURN pss_face_private.denied('invalid_state');
    END IF;

    IF v_action='begin-login' THEN
        v_email := p_operation->>'email';
        v_auth_subject := p_operation->>'authSubject';
        v_replace_hash := p_operation->>'replacePendingHash';
        IF NOT pss_face_private.auth_valid_email(v_email)
           OR (v_mode='staff-password' AND (v_auth_subject IS NULL OR v_auth_subject !~
             '^supabase:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'))
           OR (v_mode='student-email' AND v_auth_subject IS NOT NULL)
           OR (v_replace_hash IS NOT NULL AND NOT pss_face_private.auth_valid_hash(v_replace_hash))
           OR v_replace_hash=v_pending_hash THEN
            RETURN pss_face_private.denied('invalid_state');
        END IF;

        -- Lock any replaced pending row BEFORE shared send rate windows.
        -- Resend/verify/cancel also lock the pending row first.
        IF v_replace_hash IS NOT NULL THEN
            PERFORM pss_face_private.auth_close_pending(v_replace_hash,'cancelled');
        END IF;
        IF NOT pss_face_private.auth_allow_send(v_email_key,v_ip_key) THEN
            RETURN pss_face_private.denied('rate_limited');
        END IF;

        -- Only the trusted backend may call begin-login after first factor.
        -- No user/role is created here. Student-email can NEVER match staff.
        SELECT a.principal_id,a.account_version,a.email
          INTO v_account
        FROM pss_face_private.auth_accounts a
        JOIN pss_face_private.principals p ON p.id=a.principal_id
        WHERE a.email=v_email AND a.enabled AND p.enabled
          AND ((v_mode='staff-password' AND p.kind='staff' AND p.auth_subject=v_auth_subject)
            OR (v_mode='student-email' AND p.kind='student' AND a.dashboard_role='student'))
          AND pss_face_private.auth_identity_valid(
              p.auth_subject,p.kind,p.student_id,a.dashboard_role,a.email)
        FOR SHARE OF a,p;
        IF FOUND THEN
            v_principal_id:=v_account.principal_id;
            v_version:=v_account.account_version;
            v_recipient:=v_account.email;
        ELSE
            -- Realistic dummy pending row: equal public receipt, same expiry,
            -- resend budget and failed-attempt budget, but no email delivery
            -- and no possible authentication, even if a guessed HMAC matched.
            v_principal_id:=NULL; v_version:=NULL; v_recipient:=NULL;
        END IF;
        v_now:=clock_timestamp();
        v_pending_expiry:=v_now+interval '10 minutes';
        v_otp_expiry:=v_now+interval '5 minutes';
        INSERT INTO pss_face_private.auth_pending(
            pending_hash,principal_id,account_version,mode,email_key,otp_hash,
            created_at,pending_expires_at,otp_expires_at,last_sent_at)
        VALUES(
            v_pending_hash,v_principal_id,v_version,v_mode,v_email_key,v_otp_hash,
            v_now,v_pending_expiry,v_otp_expiry,v_now)
        ON CONFLICT(pending_hash) DO NOTHING;
        IF NOT FOUND THEN RETURN pss_face_private.denied('invalid_state'); END IF;
        RETURN pss_face_private.auth_delivery_receipt(v_recipient,v_otp_expiry,v_pending_expiry);
    END IF;

    -- Resend/verify use only the random pending-login cookie hash, not an
    -- email or role supplied in the second-step request. Lock for atomicity.
    SELECT * INTO v_challenge FROM pss_face_private.auth_pending
        WHERE pending_hash=v_pending_hash FOR UPDATE;
    IF NOT FOUND THEN RETURN pss_face_private.denied('pending_expired'); END IF;
    v_now:=clock_timestamp();
    IF v_challenge.state='locked' THEN RETURN pss_face_private.denied('attempts_exceeded'); END IF;
    IF v_challenge.state<>'pending' THEN RETURN pss_face_private.denied('invalid_otp'); END IF;
    IF v_challenge.pending_expires_at<=v_now THEN
        PERFORM pss_face_private.auth_close_pending(v_pending_hash,'expired');
        RETURN pss_face_private.denied('pending_expired');
    END IF;
    IF v_challenge.attempts>=5 THEN
        PERFORM pss_face_private.auth_close_pending(v_pending_hash,'locked');
        RETURN pss_face_private.denied('attempts_exceeded');
    END IF;

    IF v_action='resend-login' THEN
        IF v_challenge.send_count>=3 THEN
            RETURN pss_face_private.denied('rate_limited');
        END IF;
        IF v_now < v_challenge.last_sent_at+interval '60 seconds' THEN
            RETURN pss_face_private.denied('resend_cooldown');
        END IF;
        IF NOT pss_face_private.auth_allow_send(v_challenge.email_key,v_ip_key) THEN
            RETURN pss_face_private.denied('rate_limited');
        END IF;
        v_now:=clock_timestamp();
        IF v_challenge.pending_expires_at<=v_now THEN
            PERFORM pss_face_private.auth_close_pending(v_pending_hash,'expired');
            RETURN pss_face_private.denied('pending_expired');
        END IF;
        SELECT a.email INTO v_recipient
        FROM pss_face_private.auth_accounts a
        JOIN pss_face_private.principals p ON p.id=a.principal_id
        WHERE a.principal_id=v_challenge.principal_id
          AND a.account_version=v_challenge.account_version
          AND a.enabled AND p.enabled
          AND pss_face_private.auth_identity_valid(
              p.auth_subject,p.kind,p.student_id,a.dashboard_role,a.email)
        FOR SHARE OF a,p;
        -- If the account has disappeared/changed, treat it as a dummy;
        -- never send a code to a new address or adopt a new binding.
        IF NOT FOUND THEN v_recipient:=NULL; END IF;
        v_otp_expiry:=least(v_now+interval '5 minutes',v_challenge.pending_expires_at);
        UPDATE pss_face_private.auth_pending SET
            otp_hash=v_otp_hash,otp_expires_at=v_otp_expiry,last_sent_at=v_now,send_count=send_count+1
        WHERE pending_hash=v_pending_hash;
        -- Attempts, account binding and hard pending expiry never reset.
        RETURN pss_face_private.auth_delivery_receipt(v_recipient,v_otp_expiry,v_challenge.pending_expires_at);
    END IF;

    -- Verify: rate limit per email/IP across all newly created pending rows.
    IF v_action<>'verify-login' THEN RETURN pss_face_private.denied('invalid_state'); END IF;
    v_session_hash:=p_operation->>'sessionHash';
    v_old_session_hash:=p_operation->>'oldSessionHash';
    IF NOT pss_face_private.auth_valid_hash(v_session_hash)
       OR (v_old_session_hash IS NOT NULL AND NOT pss_face_private.auth_valid_hash(v_old_session_hash))
       OR v_session_hash=v_pending_hash OR v_session_hash=v_old_session_hash THEN
        RETURN pss_face_private.denied('invalid_state');
    END IF;
    IF NOT pss_face_private.auth_allow_verify(v_challenge.email_key,v_ip_key) THEN
        RETURN pss_face_private.denied('rate_limited');
    END IF;
    v_now:=clock_timestamp();
    IF v_challenge.pending_expires_at<=v_now THEN
        PERFORM pss_face_private.auth_close_pending(v_pending_hash,'expired');
        RETURN pss_face_private.denied('pending_expired');
    END IF;
    IF v_challenge.otp_expires_at<=v_now THEN
        -- OTP expired but password/pending may still permit an allowed resend.
        RETURN pss_face_private.denied('otp_expired');
    END IF;

    -- Re-check the immutable, currently approved account at verification.
    -- Never issue a session for a dummy row, retired account or stale revision.
    SELECT a.principal_id,a.account_version,p.auth_subject
        INTO v_account
    FROM pss_face_private.auth_accounts a
    JOIN pss_face_private.principals p ON p.id=a.principal_id
    WHERE a.principal_id=v_challenge.principal_id
      AND a.account_version=v_challenge.account_version
      AND a.enabled AND p.enabled
      AND ((v_challenge.mode='staff-password' AND p.kind='staff')
        OR (v_challenge.mode='student-email' AND p.kind='student'))
      AND pss_face_private.auth_identity_valid(
          p.auth_subject,p.kind,p.student_id,a.dashboard_role,a.email)
    FOR SHARE OF a,p;
    IF NOT FOUND OR v_challenge.otp_hash IS DISTINCT FROM v_otp_hash THEN
        v_attempts:=v_challenge.attempts+1;
        IF v_attempts>=5 THEN
            UPDATE pss_face_private.auth_pending SET attempts=5,state='locked',otp_hash=NULL,closed_at=v_now
                WHERE pending_hash=v_pending_hash;
            RETURN pss_face_private.denied('attempts_exceeded');
        ELSE
            UPDATE pss_face_private.auth_pending SET attempts=v_attempts WHERE pending_hash=v_pending_hash;
            RETURN pss_face_private.denied('invalid_otp');
        END IF;
    END IF;

    -- OTP is correct. Issue and bind the new verified session in this same
    -- transaction, then consume the OTP and revoke any replaced session.
    -- A function error aborts the transaction, never a partial login.
    v_issued:=public.pss_face_issue_session(v_account.auth_subject,v_session_hash,1800);
    IF v_issued->'ok' IS DISTINCT FROM 'true'::jsonb THEN
        IF v_issued->>'errorCode' IN ('rate_limited','unauthenticated','invalid_state') THEN
            RETURN pss_face_private.denied(v_issued->>'errorCode');
        END IF;
        RETURN pss_face_private.denied('internal');
    END IF;
    IF v_issued->>'principalId' IS DISTINCT FROM v_account.principal_id::text THEN
        RAISE EXCEPTION 'Session principal did not match the verified account.';
    END IF;
    UPDATE pss_face_private.sessions SET
        auth_verified_at=clock_timestamp(),auth_account_version=v_account.account_version
    WHERE session_hash=v_session_hash AND principal_id=v_account.principal_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Verified session could not be bound.'; END IF;

    PERFORM pss_face_private.auth_close_pending(v_pending_hash,'consumed');
    IF v_old_session_hash IS NOT NULL THEN
        UPDATE pss_face_private.sessions SET revoked_at=clock_timestamp()
        WHERE session_hash=v_old_session_hash AND revoked_at IS NULL;
    END IF;
    v_receipt:=pss_face_private.auth_session_receipt(v_session_hash);
    IF v_receipt->'authenticated' IS DISTINCT FROM 'true'::jsonb THEN
        RAISE EXCEPTION 'Verified session did not pass the final authorization guard.';
    END IF;
    RETURN v_receipt;

EXCEPTION
    WHEN invalid_text_representation OR numeric_value_out_of_range THEN
        RETURN pss_face_private.denied('invalid_state');
    WHEN unique_violation THEN
        RETURN pss_face_private.denied('invalid_state');
    -- Unexpected DB errors roll back all writes. api/auth.ts maps them to
    -- a generic unavailable response without returning SQL diagnostics.
END;
$$;
$ddl$;
  END IF;
END;
$restore$;
REVOKE ALL ON FUNCTION public.pss_auth_action(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.pss_auth_action(jsonb) TO service_role;

DO $restore$
BEGIN
  IF to_regprocedure('public.pss_attendance_action(text,jsonb)') IS NULL THEN
    EXECUTE $ddl$
CREATE FUNCTION public.pss_attendance_action(
    p_session_hash text,p_operation jsonb
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $rpc$
DECLARE
    v_action text;
    v_actor record;
    v_identity record;
    v_auth_id uuid;
    v_student record;
    v_row record;
    v_target uuid;
    v_branch text;
    v_search text;
    v_after uuid;
    v_limit integer;
    v_year integer;
    v_start date;
    v_end date;
    v_today date;
    v_profile jsonb;
    v_list jsonb:='[]'::jsonb;
    v_count integer:=0;
    v_last uuid;
    v_next uuid;
    v_attendance_id uuid;
    v_existing_status text;
    v_check boolean;
BEGIN
    -- Repeat all boundary validation in the database. A service-role grant is
    -- not itself a user identity or a permission to alter attendance.
    IF NOT pss_face_private.auth_valid_hash(p_session_hash) THEN
        RETURN pss_face_private.denied('unauthenticated');
    END IF;
    IF p_operation IS NULL OR jsonb_typeof(p_operation) IS DISTINCT FROM 'object'
       OR octet_length(p_operation::text)>4096 OR jsonb_typeof(p_operation->'action') IS DISTINCT FROM 'string' THEN
        RETURN pss_face_private.denied('invalid_request');
    END IF;
    v_action:=p_operation->>'action';

    CASE v_action
        WHEN 'list-branches' THEN
            IF NOT pss_face_private.attendance_keys(p_operation,ARRAY['action']) THEN
                RETURN pss_face_private.denied('invalid_request');
            END IF;
        WHEN 'staff-roster' THEN
            IF NOT pss_face_private.attendance_keys(p_operation,ARRAY['action','branchName','search','afterStudentId','limit'])
               OR NOT pss_face_private.attendance_text(p_operation->'branchName',120,false)
               OR NOT pss_face_private.attendance_text(p_operation->'search',80,true)
               OR jsonb_typeof(p_operation->'limit') IS DISTINCT FROM 'number'
               OR (p_operation->>'limit') !~ '^[0-9]{1,2}$' THEN
                RETURN pss_face_private.denied('invalid_request');
            END IF;
            v_limit:=(p_operation->>'limit')::integer;
            IF v_limit NOT BETWEEN 1 AND 50 THEN RETURN pss_face_private.denied('invalid_request'); END IF;
            IF jsonb_typeof(p_operation->'afterStudentId')='null' THEN
                v_after:=NULL;
            ELSE
                v_after:=pss_face_private.attendance_uuid(p_operation->'afterStudentId');
                IF v_after IS NULL THEN RETURN pss_face_private.denied('invalid_request'); END IF;
            END IF;
            v_branch:=p_operation->>'branchName';
            v_search:=p_operation->>'search';
        WHEN 'my-history' THEN
            IF NOT pss_face_private.attendance_keys(p_operation,ARRAY['action','year']) THEN
                RETURN pss_face_private.denied('invalid_request');
            END IF;
        WHEN 'student-history' THEN
            IF NOT pss_face_private.attendance_keys(p_operation,ARRAY['action','studentId','year']) THEN
                RETURN pss_face_private.denied('invalid_request');
            END IF;
            v_target:=pss_face_private.attendance_uuid(p_operation->'studentId');
            IF v_target IS NULL THEN RETURN pss_face_private.denied('invalid_request'); END IF;
        WHEN 'mark-present' THEN
            IF NOT pss_face_private.attendance_keys(p_operation,ARRAY['action','studentId','attestation'])
               OR p_operation->'attestation' IS DISTINCT FROM to_jsonb('observed-in-person'::text) THEN
                RETURN pss_face_private.denied('invalid_request');
            END IF;
            v_target:=pss_face_private.attendance_uuid(p_operation->'studentId');
            IF v_target IS NULL THEN RETURN pss_face_private.denied('invalid_request'); END IF;
        ELSE
            RETURN pss_face_private.denied('invalid_request');
    END CASE;

    IF v_action IN ('my-history','student-history') THEN
        IF jsonb_typeof(p_operation->'year') IS DISTINCT FROM 'number'
           OR (p_operation->>'year') !~ '^[0-9]{4}$' THEN
            RETURN pss_face_private.denied('invalid_request');
        END IF;
        v_year:=(p_operation->>'year')::integer;
        IF v_year NOT BETWEEN 2000 AND 2099 THEN RETURN pss_face_private.denied('invalid_request'); END IF;
        v_start:=make_date(v_year,1,1);
        v_end:=make_date(v_year+1,1,1);
    END IF;

    SELECT * INTO v_actor FROM pss_face_private.actor(p_session_hash);
    IF NOT FOUND THEN RETURN pss_face_private.denied('unauthenticated'); END IF;

    -- Independently re-check the auth revision/OTP binding even if someone
    -- accidentally reinstalled the older face actor() later. Keep locks on
    -- session, account and principal for this entire transaction.
    SELECT p.auth_subject,p.kind,p.student_id,a.dashboard_role,a.email,s.expires_at
    INTO v_identity
    FROM pss_face_private.sessions s
    JOIN pss_face_private.principals p ON p.id=s.principal_id
    JOIN pss_face_private.auth_accounts a ON a.principal_id=p.id
    WHERE s.id=v_actor.session_id AND p.id=v_actor.principal_id
      AND s.session_hash=p_session_hash AND s.revoked_at IS NULL
      AND s.auth_verified_at IS NOT NULL AND s.auth_account_version=a.account_version
      AND s.expires_at>clock_timestamp() AND p.enabled AND a.enabled
      AND pss_face_private.auth_identity_valid(p.auth_subject,p.kind,p.student_id,a.dashboard_role,a.email)
    FOR SHARE OF s,p,a;
    IF NOT FOUND THEN RETURN pss_face_private.denied('unauthenticated'); END IF;

    -- For staff, lock the currently confirmed Supabase Auth user as well.
    -- Prevent an in-flight account deletion/email/ban change from racing the
    -- attendance decision. Account role is private, not an Auth metadata claim.
    IF v_identity.kind='staff' THEN
        IF v_identity.dashboard_role NOT IN ('chairman','super_incharge','branch_incharge')
           OR v_identity.auth_subject !~ '^supabase:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
            RETURN pss_face_private.denied('unauthenticated');
        END IF;
        v_auth_id:=substring(v_identity.auth_subject FROM 10)::uuid;
        SELECT true INTO v_check FROM auth.users u
        WHERE u.id=v_auth_id AND lower(u.email)=v_identity.email
          AND u.email_confirmed_at IS NOT NULL AND u.deleted_at IS NULL
          AND (u.banned_until IS NULL OR u.banned_until<=clock_timestamp())
        FOR SHARE OF u;
        IF NOT FOUND THEN RETURN pss_face_private.denied('unauthenticated'); END IF;
    END IF;

    -- Durable DB limits persist across function instances/restarts.
    IF v_action='mark-present' THEN
        IF NOT pss_face_private.take_rate('attendance-mark',v_actor.principal_id,30,60) THEN
            RETURN pss_face_private.denied('rate_limited');
        END IF;
    ELSE
        IF NOT pss_face_private.take_rate('attendance-read',v_actor.principal_id,60,60) THEN
            RETURN pss_face_private.denied('rate_limited');
        END IF;
    END IF;

    IF v_action='my-history' THEN
        IF v_identity.kind<>'student' OR v_identity.dashboard_role<>'student' OR v_identity.student_id IS NULL THEN
            RETURN pss_face_private.denied('forbidden');
        END IF;
        v_target:=v_identity.student_id;
    ELSIF v_identity.kind<>'staff' THEN
        RETURN pss_face_private.denied('forbidden');
    END IF;

    IF v_identity.expires_at<=clock_timestamp() THEN
        RETURN pss_face_private.denied('unauthenticated');
    END IF;
    v_today:=(clock_timestamp() AT TIME ZONE 'Asia/Kolkata')::date;

    -- Staff may list only explicitly provisioned attendance-view assignments.
    IF v_action='list-branches' THEN
        FOR v_row IN
            SELECT g.branch_name,g.can_view,g.can_mark
            FROM pss_face_private.attendance_branch_grants g
            WHERE g.principal_id=v_actor.principal_id AND g.can_view
            ORDER BY g.branch_name LIMIT 101 FOR SHARE OF g
        LOOP
            v_count:=v_count+1;
            IF v_count>100 THEN RETURN pss_face_private.denied('not_ready'); END IF;
            v_list:=v_list||jsonb_build_array(jsonb_build_object(
                'branchName',v_row.branch_name,'canView',v_row.can_view,'canMark',v_row.can_mark));
        END LOOP;
        IF v_identity.expires_at<=clock_timestamp() THEN RETURN pss_face_private.denied('unauthenticated'); END IF;
        RETURN jsonb_build_object('ok',true,'todayDate',to_char(v_today,'YYYY-MM-DD'),'branches',v_list);
    END IF;

    -- Bounded keyset page. Lock the grant before obtaining scoped student rows.
    -- Search via strpos, so %/_ in a search string do not become wildcards.
    IF v_action='staff-roster' THEN
        SELECT true INTO v_check FROM pss_face_private.attendance_branch_grants g
        WHERE g.principal_id=v_actor.principal_id AND g.branch_name=v_branch AND g.can_view
        FOR SHARE OF g;
        IF NOT FOUND THEN RETURN pss_face_private.denied('forbidden'); END IF;

        v_today:=(clock_timestamp() AT TIME ZONE 'Asia/Kolkata')::date;
        FOR v_row IN
            SELECT s.id,s.trust_id,s.full_name,s.trust_branch,
                   a.id AS attendance_id,a.status AS attendance_status
            FROM public.students s
            LEFT JOIN public.attendance a ON a.student_id=s.id AND a.date=v_today
            WHERE s.trust_branch=v_branch
              AND (v_after IS NULL OR s.id>v_after)
              AND (v_search='' OR strpos(lower(s.full_name),lower(v_search))>0
                    OR strpos(lower(s.trust_id),lower(v_search))>0)
            ORDER BY s.id LIMIT (v_limit+1) FOR SHARE OF s
        LOOP
            v_count:=v_count+1;
            IF v_count>v_limit THEN
                v_next:=v_last;
                EXIT;
            END IF;
            v_profile:=pss_face_private.attendance_student(v_row.id,v_row.trust_id,v_row.full_name,v_row.trust_branch);
            IF v_profile IS NULL THEN RETURN pss_face_private.denied('not_ready'); END IF;
            v_list:=v_list||jsonb_build_array(v_profile||jsonb_build_object(
                'todayStatus',CASE WHEN v_row.attendance_id IS NULL THEN NULL
                                   ELSE pss_face_private.attendance_status(v_row.attendance_status) END));
            v_last:=v_row.id;
        END LOOP;
        IF v_identity.expires_at<=clock_timestamp() THEN RETURN pss_face_private.denied('unauthenticated'); END IF;
        RETURN jsonb_build_object('ok',true,'todayDate',to_char(v_today,'YYYY-MM-DD'),
            'branchName',v_branch,'students',v_list,'nextCursor',v_next);
    END IF;

    -- Students can only read their bound row. Staff may read or write a
    -- student only if that student's CURRENT branch matches a private grant.
    -- Lock both the target and permission; never distinguish unscoped from
    -- nonexistent IDs in the returned error. Mark locks the student for
    -- update, serializing concurrent marks and percentage triggers.
    IF v_action='my-history' THEN
        SELECT s.id,s.trust_id,s.full_name,s.trust_branch INTO v_student
        FROM public.students s WHERE s.id=v_target FOR SHARE OF s;
    ELSIF v_action='student-history' THEN
        SELECT s.id,s.trust_id,s.full_name,s.trust_branch INTO v_student
        FROM public.students s
        JOIN pss_face_private.attendance_branch_grants g
          ON g.principal_id=v_actor.principal_id AND g.branch_name=s.trust_branch AND g.can_view
        WHERE s.id=v_target
        FOR SHARE OF s,g;
    ELSE
        SELECT s.id,s.trust_id,s.full_name,s.trust_branch INTO v_student
        FROM public.students s
        JOIN pss_face_private.attendance_branch_grants g
          ON g.principal_id=v_actor.principal_id AND g.branch_name=s.trust_branch
         AND g.can_view AND g.can_mark
        WHERE s.id=v_target
        FOR UPDATE OF s FOR SHARE OF g;
    END IF;
    IF NOT FOUND THEN RETURN pss_face_private.denied('forbidden'); END IF;
    IF v_identity.expires_at<=clock_timestamp() THEN RETURN pss_face_private.denied('unauthenticated'); END IF;

    v_profile:=pss_face_private.attendance_student(v_student.id,v_student.trust_id,v_student.full_name,v_student.trust_branch);
    IF v_profile IS NULL THEN RETURN pss_face_private.denied('not_ready'); END IF;

    IF v_action IN ('my-history','student-history') THEN
        -- A unique student/date key bounds a single year to at most 366 rows.
        -- Defensive limit 367 catches unexpected schema/data regressions.
        FOR v_row IN
            SELECT a.date,a.status FROM public.attendance a
            WHERE a.student_id=v_student.id AND a.date>=v_start AND a.date<v_end
            ORDER BY a.date LIMIT 367
        LOOP
            v_count:=v_count+1;
            IF v_count>366 THEN RETURN pss_face_private.denied('not_ready'); END IF;
            v_list:=v_list||jsonb_build_array(jsonb_build_object(
                'date',to_char(v_row.date,'YYYY-MM-DD'),
                'status',pss_face_private.attendance_status(v_row.status)));
        END LOOP;
        IF v_identity.expires_at<=clock_timestamp() THEN RETURN pss_face_private.denied('unauthenticated'); END IF;
        RETURN jsonb_build_object('ok',true,'year',v_year,'student',v_profile,'records',v_list);
    END IF;

    -- Only mark-present reaches this block. No caller-supplied date/status,
    -- self-mark, GPS bypass, descriptor, automatic match, or backdating.
    -- Derive IST date after the scope/row locks, immediately before writing.
    v_today:=(clock_timestamp() AT TIME ZONE 'Asia/Kolkata')::date;
    IF v_identity.expires_at<=clock_timestamp() THEN RETURN pss_face_private.denied('unauthenticated'); END IF;
    INSERT INTO public.attendance(id,student_id,date,status,method)
    VALUES(pg_catalog.gen_random_uuid(),v_student.id,v_today,'present','staff_supervised')
    ON CONFLICT(student_id,date) DO NOTHING
    RETURNING id INTO v_attendance_id;

    IF FOUND THEN
        -- Audit only a newly committed row. Existing record and trigger
        -- behavior is preserved. Audit failure rolls back the attendance write.
        INSERT INTO pss_face_private.attendance_audit(actor_id,student_id,attendance_date,event)
        VALUES(v_actor.principal_id,v_student.id,v_today,'staff-present');

        RETURN jsonb_build_object('ok',true,'studentId',v_student.id,
            'date',to_char(v_today,'YYYY-MM-DD'),'status','present','outcome','recorded');
    END IF;

    SELECT a.status INTO v_existing_status FROM public.attendance a
    WHERE a.student_id=v_student.id AND a.date=v_today FOR SHARE OF a;
    IF NOT FOUND THEN RETURN pss_face_private.denied('invalid_state'); END IF;

    IF v_existing_status='present' THEN
        RETURN jsonb_build_object('ok',true,'studentId',v_student.id,
            'date',to_char(v_today,'YYYY-MM-DD'),'status','present','outcome','already-present');
    END IF;
    RETURN pss_face_private.denied('existing_record');

EXCEPTION WHEN OTHERS THEN
    -- PL/pgSQL rolls back the block on exception (including any new row and
    -- audit), and returns no raw database details to the HTTP caller.
    -- Do not swallow query cancellation or automatically retry writes.
    RETURN pss_face_private.denied('internal');
END;
$rpc$;
$ddl$;
  END IF;
END;
$restore$;
REVOKE ALL ON FUNCTION public.pss_attendance_action(text,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.pss_attendance_action(text,jsonb) TO service_role;
REVOKE ALL ON FUNCTION public.pss_face_issue_session(text,text,integer)
 FROM PUBLIC, anon, authenticated, service_role;

-- Existing grants are preserved. Every dashboard query also checks the
-- current account revision and current attendance branch scope.
CREATE TABLE IF NOT EXISTS pss_face_private.dashboard_read_grants (
  principal_id uuid NOT NULL REFERENCES pss_face_private.principals(id) ON DELETE CASCADE,
  branch_name text NOT NULL CHECK (length(btrim(branch_name)) BETWEEN 1 AND 120),
  account_version uuid NOT NULL,
  approved_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY(principal_id,branch_name)
);
ALTER TABLE pss_face_private.dashboard_read_grants ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON pss_face_private.dashboard_read_grants FROM PUBLIC, anon, authenticated, service_role;

-- DB administrator only. Independently verify the person and branch before
-- granting. Must also have existing attendance view authorization.
CREATE OR REPLACE FUNCTION pss_face_private.approve_dashboard_read(p_principal uuid,p_branch text)
RETURNS void LANGUAGE plpgsql SET search_path='' AS $$
DECLARE v_version uuid;
BEGIN
  SELECT a.account_version INTO v_version
  FROM pss_face_private.auth_accounts a
  JOIN pss_face_private.principals p ON p.id=a.principal_id
  JOIN pss_face_private.attendance_branch_grants g ON g.principal_id=p.id
  WHERE p.id=p_principal AND p.enabled AND p.kind='staff' AND a.enabled
    AND a.dashboard_role IN ('chairman','super_incharge','branch_incharge')
    AND g.branch_name=p_branch AND g.can_view
    AND pss_face_private.auth_identity_valid(p.auth_subject,p.kind,p.student_id,a.dashboard_role,a.email)
  FOR SHARE OF a,p,g;
  IF NOT FOUND THEN RAISE EXCEPTION 'Approve the verified staff identity and attendance branch grant first.'; END IF;
  INSERT INTO pss_face_private.dashboard_read_grants(principal_id,branch_name,account_version)
    VALUES(p_principal,p_branch,v_version)
    ON CONFLICT(principal_id,branch_name) DO UPDATE
    SET account_version=excluded.account_version,approved_at=clock_timestamp();
END;
$$;
REVOKE ALL ON FUNCTION pss_face_private.approve_dashboard_read(uuid,text) FROM PUBLIC,anon,authenticated,service_role;

-- Pick only known display fields; missing optional legacy columns are omitted.
CREATE OR REPLACE FUNCTION pss_face_private.dashboard_pick(p_row jsonb,p_keys text[])
RETURNS jsonb LANGUAGE sql IMMUTABLE SET search_path='' AS $$
  SELECT coalesce(jsonb_object_agg(e.key,e.value),'{}'::jsonb)
  FROM jsonb_each(p_row) e WHERE e.key=ANY(p_keys)
$$;
REVOKE ALL ON FUNCTION pss_face_private.dashboard_pick(jsonb,text[]) FROM PUBLIC,anon,authenticated,service_role;


-- Bootstrap the already verified chairman's branch access only if this
-- account has never had a dashboard approval. Do not refresh stale grants.
INSERT INTO pss_face_private.dashboard_read_grants(principal_id,branch_name,account_version)
SELECT a.principal_id,g.branch_name,a.account_version
FROM pss_face_private.auth_accounts a JOIN pss_face_private.principals p ON p.id=a.principal_id
JOIN pss_face_private.attendance_branch_grants g ON g.principal_id=p.id AND g.can_view
WHERE a.enabled AND p.enabled AND p.kind='staff' AND a.dashboard_role='chairman'
 AND pss_face_private.auth_identity_valid(p.auth_subject,p.kind,p.student_id,a.dashboard_role,a.email)
 AND NOT EXISTS(SELECT 1 FROM pss_face_private.dashboard_read_grants d WHERE d.principal_id=p.id)
ON CONFLICT DO NOTHING;

-- Private documents: preserve existing objects and URLs but prevent anonymous/direct browser access.
UPDATE storage.buckets SET public=false WHERE id='documents' AND public IS DISTINCT FROM false;
INSERT INTO storage.buckets(id,name,public) VALUES('documents','documents',false) ON CONFLICT(id) DO NOTHING;
DROP POLICY IF EXISTS pss_documents_server_only ON storage.objects;
CREATE POLICY pss_documents_server_only ON storage.objects AS RESTRICTIVE FOR ALL TO anon, authenticated
 USING(bucket_id<>'documents') WITH CHECK(bucket_id<>'documents');
ALTER TABLE public.notices ADD COLUMN IF NOT EXISTS pss_archived_at timestamptz;
ALTER TABLE public.applications ADD COLUMN IF NOT EXISTS chairman_comment text,
 ADD COLUMN IF NOT EXISTS branch_incharge_comment text, ADD COLUMN IF NOT EXISTS super_incharge_comment text,
 ADD COLUMN IF NOT EXISTS file_url text;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS status text;

CREATE OR REPLACE FUNCTION public.pss_portal_action(p_session_hash text,p_operation jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
 staff public.incharges%ROWTYPE; approved_principal uuid; approved_branch text;
 actor_row record; account_row pss_face_private.auth_accounts%ROWTYPE;
 allowed text[]; act text; target uuid; payload jsonb; s public.students%ROWTYPE;
 app public.applications%ROWTYPE; n public.notices%ROWTYPE;
 b public.branches%ROWTYPE; next_status text; expected text; comment_text text;
 cols text; branch_list text[]; result jsonb; field_name text; doc_user uuid;
BEGIN
 SELECT * INTO actor_row FROM pss_face_private.actor(p_session_hash);
 IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'code','not-authenticated'); END IF;
 SELECT * INTO account_row FROM pss_face_private.auth_accounts WHERE principal_id=actor_row.principal_id;
 act:=p_operation->>'action'; payload:=p_operation->'data';
 IF jsonb_typeof(payload) IS DISTINCT FROM 'object' THEN RETURN jsonb_build_object('ok',false,'code','bad-request'); END IF;

 IF act='student-profile' THEN
   IF actor_row.kind<>'student' THEN RETURN jsonb_build_object('ok',false,'code','forbidden'); END IF;
   SELECT * INTO s FROM public.students WHERE id=actor_row.student_id;
   IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'code','forbidden'); END IF;
   RETURN jsonb_build_object('ok',true,'student',pss_face_private.dashboard_pick(to_jsonb(s),ARRAY['id','trust_id','full_name','trust_branch','college_name','pin_number','mobile_number','trust_attendance_percentage'])||jsonb_build_object('email',account_row.email));
 END IF;

 IF act='submit-application' THEN
   IF actor_row.kind<>'student' THEN RETURN jsonb_build_object('ok',false,'code','forbidden'); END IF;
   SELECT * INTO s FROM public.students WHERE id=actor_row.student_id FOR SHARE;
   IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'code','forbidden'); END IF;
   IF length(btrim(coalesce(payload->>'requesting_for',''))) NOT BETWEEN 1 AND 500
      OR length(btrim(coalesce(payload->>'academic_year',''))) NOT BETWEEN 1 AND 40
      OR coalesce(payload->>'document_path','') !~ '^documents/applications/[0-9a-f-]{36}\.(pdf|jpg|png)$'
      OR jsonb_typeof(payload->'academic_records') IS DISTINCT FROM 'array' OR jsonb_array_length(payload->'academic_records')>12
      OR octet_length(payload::text)>20000 THEN RETURN jsonb_build_object('ok',false,'code','bad-request'); END IF;
   IF NOT pss_face_private.take_rate('student-application-submit',actor_row.principal_id,10,3600) THEN
     RETURN jsonb_build_object('ok',false,'code','rate-limited'); END IF;
   -- Existing student identity and branch are authoritative; never trust them from the client.
   -- Preserve all previous requests. Attachments are handled separately by the Trust.
   INSERT INTO public.applications(student_id,full_name,college_name,email,requesting_for,academic_year,contribution,trust_branch,phone_no,trust_attendance,college_attendance,ceep_rank,ecet_rank,academic_records,status,file_url)
   VALUES(s.trust_id,s.full_name,s.college_name,account_row.email,btrim(payload->>'requesting_for'),btrim(payload->>'academic_year'),
      left(coalesce(payload->>'contribution',''),2000),s.trust_branch,s.mobile_number,
      coalesce(to_jsonb(s)->>'trust_attendance_percentage',''),left(coalesce(payload->>'college_attendance',''),20),
      left(coalesce(payload->>'ceep_rank',''),30),left(coalesce(payload->>'ecet_rank',''),30),
      CASE WHEN jsonb_typeof(payload->'academic_records')='array' THEN payload->'academic_records' ELSE '[]'::jsonb END,'pending_branch',payload->>'document_path')
   RETURNING id INTO target;
   RETURN jsonb_build_object('ok',true,'id',target);
 END IF;

 IF act='revoke-sessions' THEN
   IF actor_row.kind<>'staff' OR NOT EXISTS(SELECT 1 FROM pss_face_private.principals p WHERE p.id=actor_row.principal_id AND p.auth_subject=payload->>'subject') THEN
      RETURN jsonb_build_object('ok',false,'code','forbidden'); END IF;
   UPDATE pss_face_private.sessions SET revoked_at=clock_timestamp() WHERE principal_id=actor_row.principal_id AND revoked_at IS NULL;
   RETURN jsonb_build_object('ok',true);
 END IF;
 IF actor_row.kind<>'staff' THEN RETURN jsonb_build_object('ok',false,'code','forbidden'); END IF;
 SELECT array_agg(g.branch_name) INTO allowed
 FROM pss_face_private.attendance_branch_grants g
 JOIN pss_face_private.dashboard_read_grants d ON d.principal_id=g.principal_id AND d.branch_name=g.branch_name
 WHERE g.principal_id=actor_row.principal_id AND g.can_view AND d.account_version=account_row.account_version;
 IF coalesce(cardinality(allowed),0)=0 THEN RETURN jsonb_build_object('ok',false,'code','no-branch-grant'); END IF;

 -- A signed-in chairman must explicitly verify the staff member, role and
 -- visible branches. Never translate an unreviewed legacy row into privileges.
 IF act='approve-staff-login' THEN
   IF account_row.dashboard_role IS DISTINCT FROM 'chairman'
      OR payload->'verified' IS DISTINCT FROM 'true'::jsonb
      OR jsonb_typeof(payload->'branches') IS DISTINCT FROM 'array' THEN
     RETURN jsonb_build_object('ok',false,'code','forbidden'); END IF;
   SELECT * INTO staff FROM public.incharges i WHERE i.id=(payload->>'id')::uuid FOR SHARE;
   IF NOT FOUND OR staff.role IS NULL OR staff.role NOT IN ('branch_incharge','super_incharge')
      OR staff.role IS DISTINCT FROM payload->>'role'
      OR lower(btrim(staff.email)) IS DISTINCT FROM lower(btrim(payload->>'email'))
      OR NOT pss_face_private.auth_identity_valid('supabase:'||staff.id::text,'staff',NULL,staff.role,lower(btrim(staff.email))) THEN
     RETURN jsonb_build_object('ok',false,'code','staff-binding'); END IF;
   SELECT array_agg(DISTINCT btrim(x) ORDER BY btrim(x)) INTO branch_list
   FROM regexp_split_to_table(coalesce(staff.branch::text,''),',') t(x)
   WHERE btrim(x)=ANY(allowed);
   IF coalesce(cardinality(branch_list),0)=0 OR NOT (to_jsonb(branch_list) @> (payload->'branches')
     AND to_jsonb(branch_list) <@ (payload->'branches'))
     OR EXISTS(SELECT 1 FROM unnest(branch_list) bname WHERE NOT EXISTS(
       SELECT 1 FROM public.students st WHERE st.trust_branch=bname)) THEN
     RETURN jsonb_build_object('ok',false,'code','conflict'); END IF;
   SELECT p.id INTO approved_principal FROM pss_face_private.principals p
    WHERE p.auth_subject='supabase:'||staff.id::text FOR UPDATE;
   IF FOUND THEN
     IF NOT EXISTS(SELECT 1 FROM pss_face_private.auth_accounts a JOIN pss_face_private.principals p ON p.id=a.principal_id
       WHERE a.principal_id=approved_principal AND p.enabled AND a.enabled AND a.email=lower(btrim(staff.email))
        AND a.dashboard_role=staff.role AND p.kind='staff') THEN
       RETURN jsonb_build_object('ok',false,'code','conflict'); END IF;
   ELSE
     approved_principal:=pss_face_private.provision_auth_account('supabase:'||staff.id::text,lower(btrim(staff.email)),staff.role,NULL);
   END IF;
   FOREACH approved_branch IN ARRAY branch_list LOOP
     IF NOT EXISTS(SELECT 1 FROM pss_face_private.attendance_branch_grants g
        WHERE g.principal_id=approved_principal AND g.branch_name=approved_branch AND g.can_view) THEN
       PERFORM pss_face_private.attendance_set_branch_grant(approved_principal,approved_branch,true,false);
     END IF;
     PERFORM pss_face_private.approve_dashboard_read(approved_principal,approved_branch);
   END LOOP;
   RETURN jsonb_build_object('ok',true);
 END IF;

 IF act IN ('update-student','suspend-student','approve-student-login') THEN
   target:=(payload->>'id')::uuid;
   SELECT * INTO s FROM public.students WHERE id=target AND trust_branch=ANY(allowed) FOR UPDATE;
   IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'code','forbidden'); END IF;
   IF act='approve-student-login' THEN
     IF account_row.dashboard_role<>'chairman' OR payload->'verified' IS DISTINCT FROM 'true'::jsonb
       OR NOT pss_face_private.auth_valid_email(lower(btrim(s.email)))
       OR lower(btrim(s.email)) IS DISTINCT FROM lower(btrim(payload->>'email'))
       OR coalesce((to_jsonb(s)->>'status')='Suspended',false)
       OR (SELECT count(*) FROM public.students z WHERE lower(btrim(z.email))=lower(btrim(s.email)))<>1
     THEN RETURN jsonb_build_object('ok',false,'code','forbidden'); END IF;
     IF EXISTS(SELECT 1 FROM pss_face_private.principals p WHERE p.student_id=target) THEN
       IF NOT EXISTS(SELECT 1 FROM pss_face_private.principals p JOIN pss_face_private.auth_accounts a ON a.principal_id=p.id
          WHERE p.student_id=target AND p.enabled AND a.enabled AND a.dashboard_role='student' AND a.email=lower(btrim(s.email)))
       THEN RETURN jsonb_build_object('ok',false,'code','conflict'); END IF;
     ELSE
       PERFORM pss_face_private.provision_auth_account('student:'||target::text,lower(btrim(s.email)),'student',target);
     END IF;
     RETURN jsonb_build_object('ok',true);
   END IF;
   IF act='suspend-student' THEN
     IF account_row.dashboard_role NOT IN ('chairman','super_incharge') THEN RETURN jsonb_build_object('ok',false,'code','forbidden'); END IF;
     UPDATE public.students SET status='Suspended' WHERE id=target;
     UPDATE pss_face_private.auth_accounts a SET enabled=false FROM pss_face_private.principals p
      WHERE p.id=a.principal_id AND p.student_id=target AND p.kind='student' AND a.enabled;
     RETURN jsonb_build_object('ok',true);
   END IF;
   -- Never change a verified login's email, identity or branch through a generic edit.
   IF (payload ? 'email' AND payload->>'email' IS DISTINCT FROM s.email)
      OR (payload ? 'trust_branch' AND payload->>'trust_branch' IS DISTINCT FROM s.trust_branch)
      OR (payload ? 'status' AND payload->>'status' IS DISTINCT FROM to_jsonb(s)->>'status')
   THEN RETURN jsonb_build_object('ok',false,'code','protected-field'); END IF;
   -- Explicit allowlist; intersect only with actual columns of the original schema.
   SELECT string_agg(format('%I = x.%I',column_name,column_name),',') INTO cols
   FROM information_schema.columns WHERE table_schema='public' AND table_name='students'
     AND column_name=ANY(ARRAY['full_name','father_name','mother_name','father_mobile','mother_mobile','dob','gender','cast','mobile_number','address','ssc_school','ssc_board','ssc_year','ssc_percentage','course_type','class_standard','college_name','branch','year_of_joining','pin_number','diploma_percentage','btech_college','btech_year','btech_branch','btech_pin','university_name'])
     AND payload ? column_name;
   IF cols IS NULL THEN RETURN jsonb_build_object('ok',false,'code','bad-request'); END IF;
   EXECUTE 'UPDATE public.students AS t SET '||cols||' FROM jsonb_populate_record(NULL::public.students,$1) x WHERE t.id=$2'
     USING payload,target;
   RETURN jsonb_build_object('ok',true);
 END IF;

 IF act IN ('application-status','application-document') THEN
   target:=(payload->>'id')::uuid;
   SELECT * INTO app FROM public.applications WHERE id=target FOR UPDATE;
   IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'code','forbidden'); END IF;
   IF (SELECT count(*) FROM public.students z WHERE app.student_id::text=z.id::text OR app.student_id::text=z.trust_id)<>1
      OR NOT EXISTS(SELECT 1 FROM public.students z WHERE (app.student_id::text=z.id::text OR app.student_id::text=z.trust_id) AND z.trust_branch=ANY(allowed))
   THEN RETURN jsonb_build_object('ok',false,'code','forbidden'); END IF;
   IF act='application-document' THEN
     SELECT * INTO s FROM public.students z WHERE app.student_id::text=z.id::text OR app.student_id::text=z.trust_id;
     RETURN jsonb_build_object('ok',true,'document',app.file_url,'trustId',s.trust_id);
   END IF;
   CASE account_row.dashboard_role WHEN 'branch_incharge' THEN expected:='pending_branch'; next_status:='pending_super'; field_name:='branch_incharge_comment';
    WHEN 'super_incharge' THEN expected:='pending_super'; next_status:='pending_chairman';field_name:='super_incharge_comment';
    WHEN 'chairman' THEN expected:='pending_chairman';next_status:='approved';field_name:='chairman_comment';
    ELSE RETURN jsonb_build_object('ok',false,'code','forbidden'); END CASE;
   IF app.status::text IS DISTINCT FROM expected THEN RETURN jsonb_build_object('ok',false,'code','conflict'); END IF;
   IF payload->>'status'='rejected' THEN next_status:='rejected';
   ELSIF payload->>'status' IS DISTINCT FROM 'approved' THEN RETURN jsonb_build_object('ok',false,'code','bad-request'); END IF;
   comment_text:=left(coalesce(payload->>'comment',''),2000);
   EXECUTE format('UPDATE public.applications SET status=%L,%I=$1 WHERE id=$2',next_status,field_name) USING comment_text,target;
   RETURN jsonb_build_object('ok',true,'status',next_status);
 END IF;

 IF account_row.dashboard_role<>'chairman' THEN RETURN jsonb_build_object('ok',false,'code','forbidden'); END IF;
 IF act IN ('add-notice','update-notice','archive-notice') THEN
   IF act<>'add-notice' THEN
     target:=(payload->>'id')::uuid;
     SELECT * INTO n FROM public.notices WHERE id=target FOR UPDATE;
     IF NOT FOUND OR EXISTS(SELECT 1 FROM jsonb_array_elements_text(to_jsonb(n)->'branches') x WHERE x='All' OR NOT x=ANY(allowed))
       THEN RETURN jsonb_build_object('ok',false,'code','forbidden'); END IF;
     IF act='archive-notice' THEN
       -- No hard delete: preserve the original notice and its audience.
       UPDATE public.notices SET pss_archived_at=clock_timestamp() WHERE id=target;
       RETURN jsonb_build_object('ok',true);
     END IF;
   END IF;
   SELECT array_agg(DISTINCT x) INTO branch_list FROM jsonb_array_elements_text(payload->'branches') x;
   IF coalesce(cardinality(branch_list),0)=0 OR NOT branch_list <@ allowed
      OR length(btrim(coalesce(payload->>'title',''))) NOT BETWEEN 1 AND 200
      OR length(btrim(coalesce(payload->>'content',''))) NOT BETWEEN 1 AND 5000
     THEN RETURN jsonb_build_object('ok',false,'code','bad-request'); END IF;
   -- Use the actual original column type (text[] or jsonb) through its row type.
   n:=jsonb_populate_record(NULL::public.notices,jsonb_build_object('title',btrim(payload->>'title'),'content',btrim(payload->>'content'),'branches',to_jsonb(branch_list),'created_by',account_row.email));
   IF act='add-notice' THEN
     INSERT INTO public.notices(title,content,branches,created_by) VALUES(n.title,n.content,n.branches,n.created_by);
   ELSE UPDATE public.notices SET title=n.title,content=n.content,branches=n.branches WHERE id=target; END IF;
   RETURN jsonb_build_object('ok',true);
 END IF;
 IF act='update-branch' THEN
   target:=(payload->>'id')::uuid;
   SELECT * INTO b FROM public.branches WHERE id=target AND name=ANY(allowed) FOR UPDATE;
   IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'code','forbidden'); END IF;
   IF payload->>'name' IS DISTINCT FROM b.name THEN RETURN jsonb_build_object('ok',false,'code','protected-field'); END IF;
   IF (payload->>'latitude')::numeric NOT BETWEEN -90 AND 90 OR (payload->>'longitude')::numeric NOT BETWEEN -180 AND 180
      OR (payload->>'radius')::numeric NOT BETWEEN 1 AND 5000 THEN RETURN jsonb_build_object('ok',false,'code','bad-request'); END IF;
   UPDATE public.branches SET latitude=(payload->>'latitude')::numeric,longitude=(payload->>'longitude')::numeric,radius=(payload->>'radius')::numeric WHERE id=target;
   RETURN jsonb_build_object('ok',true);
 END IF;
 RETURN jsonb_build_object('ok',false,'code','bad-request');
EXCEPTION WHEN invalid_text_representation OR numeric_value_out_of_range OR check_violation OR not_null_violation OR unique_violation OR invalid_parameter_value THEN
 RETURN jsonb_build_object('ok',false,'code','bad-request');
END $$;
REVOKE ALL ON FUNCTION public.pss_portal_action(text,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.pss_portal_action(text,jsonb) TO service_role;
CREATE OR REPLACE FUNCTION public.pss_dashboard_recovery(p_session_hash text,p_action text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
  v_actor record; v_account pss_face_private.auth_accounts%ROWTYPE;
  v_branches text[]; v_today date := (clock_timestamp() AT TIME ZONE 'Asia/Kolkata')::date;
  v_students jsonb; v_apps jsonb; v_att jsonb; v_notices jsonb; v_staff jsonb; v_branch_rows jsonb;
  v_student_keys text[] := ARRAY['id','trust_id','full_name','father_name','mother_name','father_mobile','mother_mobile','dob','gender','cast','email','mobile_number','address','trust_branch','ssc_school','ssc_board','ssc_year','ssc_percentage','course_type','college_name','branch','year_of_joining','pin_number','diploma_percentage','btech_college','btech_year','btech_branch','btech_pin','status','class_standard','university_name','created_at','trust_attendance_percentage'];
  v_app_keys text[] := ARRAY['id','student_id','full_name','college_name','pin_number','phone_number','email','requesting_for','contribution','status','trust_branch','trust_attendance','college_attendance','academic_year','ceep_rank','ecet_rank','phone_no','pin_no','date','branch_incharge_comment','super_incharge_comment','chairman_comment','created_at'];
BEGIN
  IF p_action IS NULL OR p_action NOT IN ('dashboard','student-applications') THEN RETURN jsonb_build_object('ok',false,'code','bad-request'); END IF;
  SELECT * INTO v_actor FROM pss_face_private.actor(p_session_hash);
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'code','not-authenticated'); END IF;
  SELECT * INTO v_account FROM pss_face_private.auth_accounts WHERE principal_id=v_actor.principal_id;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'code','not-authenticated'); END IF;

  IF p_action='student-applications' THEN
    IF v_actor.kind<>'student' OR v_account.dashboard_role<>'student' THEN RETURN jsonb_build_object('ok',false,'code','forbidden'); END IF;
    SELECT coalesce(jsonb_agg(r.item ORDER BY r.sort_time DESC NULLS LAST,r.id),'[]') INTO v_apps
    FROM (
      SELECT a.id,(to_jsonb(a)->>'created_at') AS sort_time,
        pss_face_private.dashboard_pick(to_jsonb(a),ARRAY['id','status','requesting_for','academic_year','created_at','date'])
          || jsonb_build_object('status',coalesce(a.status::text,'unknown')) AS item
      FROM public.applications a
      JOIN public.students s ON s.id=v_actor.student_id
      WHERE (a.student_id::text=s.id::text OR a.student_id::text=s.trust_id)
        AND (SELECT count(*) FROM public.students z WHERE a.student_id::text=z.id::text OR a.student_id::text=z.trust_id)=1
      ORDER BY (to_jsonb(a)->>'created_at') DESC NULLS LAST,a.id LIMIT 2001
    ) r;
    IF jsonb_array_length(v_apps)>2000 THEN RETURN jsonb_build_object('ok',false,'code','too-many-records'); END IF;
    RETURN jsonb_build_object('ok',true,'applications',v_apps);
  END IF;

  IF v_actor.kind<>'staff' OR v_account.dashboard_role NOT IN ('chairman','super_incharge','branch_incharge') THEN
    RETURN jsonb_build_object('ok',false,'code','forbidden');
  END IF;
  SELECT array_agg(d.branch_name ORDER BY d.branch_name) INTO v_branches
  FROM pss_face_private.dashboard_read_grants d
  JOIN pss_face_private.attendance_branch_grants g ON g.principal_id=d.principal_id AND g.branch_name=d.branch_name
  WHERE d.principal_id=v_actor.principal_id AND d.account_version=v_account.account_version AND g.can_view;
  IF coalesce(cardinality(v_branches),0)=0 THEN RETURN jsonb_build_object('ok',false,'code','no-branch-grant'); END IF;

  SELECT coalesce(jsonb_agg(r.item ORDER BY r.sort_time DESC NULLS LAST,r.id),'[]') INTO v_students FROM (
    SELECT s.id,(to_jsonb(s)->>'created_at') AS sort_time,
      pss_face_private.dashboard_pick(to_jsonb(s),v_student_keys) AS item
    FROM public.students s WHERE s.trust_branch=ANY(v_branches)
    ORDER BY (to_jsonb(s)->>'created_at') DESC NULLS LAST,s.id LIMIT 2001
  ) r;

  -- Applications use legacy text SID or UUID. Require one unambiguous current
  -- student mapping; never authorize using an unverified application branch.
  SELECT coalesce(jsonb_agg(r.item ORDER BY r.sort_time DESC NULLS LAST,r.id),'[]') INTO v_apps FROM (
    SELECT a.id,(to_jsonb(a)->>'created_at') AS sort_time,
      pss_face_private.dashboard_pick(to_jsonb(a),v_app_keys)
        || jsonb_build_object('status',coalesce(a.status::text,'unknown'),
             'trust_branch',s.trust_branch,
             'father_mobile',to_jsonb(s)->'father_mobile','mother_mobile',to_jsonb(s)->'mother_mobile',
             'live_trust_attendance',to_jsonb(s)->'trust_attendance_percentage',
             'academic_records',(SELECT coalesce(jsonb_agg(pss_face_private.dashboard_pick(j.value,ARRAY['semester','gpa','backlogs']) ORDER BY j.ord),'[]'::jsonb)
               FROM jsonb_array_elements(CASE WHEN jsonb_typeof(to_jsonb(a)->'academic_records')='array' THEN to_jsonb(a)->'academic_records' ELSE '[]'::jsonb END) WITH ORDINALITY j(value,ord)
               WHERE jsonb_typeof(j.value)='object'),
             'has_document',coalesce(length(btrim(a.file_url)),0)>0,'file_url',NULL) AS item
    FROM public.applications a
    JOIN public.students s ON (a.student_id::text=s.id::text OR a.student_id::text=s.trust_id)
    WHERE s.trust_branch=ANY(v_branches)
      AND (SELECT count(*) FROM public.students z WHERE a.student_id::text=z.id::text OR a.student_id::text=z.trust_id)=1
    ORDER BY (to_jsonb(a)->>'created_at') DESC NULLS LAST,a.id LIMIT 2001
  ) r;

  SELECT coalesce(jsonb_agg(r.item ORDER BY r.sort_time DESC NULLS LAST,r.id),'[]') INTO v_att FROM (
    SELECT a.id,(to_jsonb(a)->>'created_at') AS sort_time,
      pss_face_private.dashboard_pick(to_jsonb(a),ARRAY['id','student_id','date','status','method','created_at','time'])
        || jsonb_build_object('students',pss_face_private.dashboard_pick(to_jsonb(s),ARRAY['id','full_name','trust_id','college_name','trust_branch'])) AS item
    FROM public.attendance a JOIN public.students s ON s.id=a.student_id
    WHERE s.trust_branch=ANY(v_branches) AND a.date=v_today
    ORDER BY (to_jsonb(a)->>'created_at') DESC NULLS LAST,a.id LIMIT 2001
  ) r;

  SELECT coalesce(jsonb_agg(r.item ORDER BY r.sort_time DESC NULLS LAST,r.id),'[]') INTO v_notices FROM (
    SELECT n.id,(to_jsonb(n)->>'created_at') AS sort_time,
       pss_face_private.dashboard_pick(to_jsonb(n),ARRAY['id','title','content','branches','created_at','created_by']) AS item
    FROM public.notices n
    WHERE n.pss_archived_at IS NULL AND EXISTS(SELECT 1 FROM jsonb_array_elements_text(
      CASE WHEN jsonb_typeof(to_jsonb(n)->'branches')='array' THEN to_jsonb(n)->'branches' ELSE '[]'::jsonb END
    ) nb(branch) WHERE nb.branch=ANY(v_branches) OR nb.branch='All')
    ORDER BY (to_jsonb(n)->>'created_at') DESC NULLS LAST,n.id LIMIT 2001
  ) r;

  SELECT coalesce(jsonb_agg(r.item ORDER BY r.name,r.id),'[]') INTO v_branch_rows FROM (
    SELECT b.id,b.name,
      pss_face_private.dashboard_pick(to_jsonb(b),ARRAY['id','name','latitude','longitude','radius','created_at']) AS item
    FROM public.branches b WHERE b.name=ANY(v_branches)
    ORDER BY b.name,b.id LIMIT 2001
  ) r;

  v_staff:='[]'::jsonb;
  IF v_account.dashboard_role='chairman' THEN
    SELECT coalesce(jsonb_agg(r.item ORDER BY r.sort_time DESC NULLS LAST,r.id),'[]') INTO v_staff FROM (
      SELECT i.id,(to_jsonb(i)->>'created_at') AS sort_time,
        pss_face_private.dashboard_pick(to_jsonb(i),ARRAY['id','email','full_name','role','created_at'])
        || jsonb_build_object('login_approved',EXISTS(
            SELECT 1 FROM pss_face_private.principals p JOIN pss_face_private.auth_accounts aa ON aa.principal_id=p.id
            JOIN pss_face_private.dashboard_read_grants dg ON dg.principal_id=p.id AND dg.account_version=aa.account_version
            JOIN pss_face_private.attendance_branch_grants ag ON ag.principal_id=p.id AND ag.branch_name=dg.branch_name AND ag.can_view
            WHERE p.auth_subject='supabase:'||i.id::text AND aa.email=lower(btrim(i.email)) AND aa.dashboard_role=i.role
            AND aa.enabled AND p.enabled AND dg.branch_name=ANY(v_branches)
            AND pss_face_private.auth_identity_valid(p.auth_subject,p.kind,p.student_id,aa.dashboard_role,aa.email)
          ),'branch',(SELECT string_agg(btrim(b.name),', ' ORDER BY btrim(b.name))
           FROM regexp_split_to_table(coalesce(i.branch::text,''),',') b(name) WHERE btrim(b.name)=ANY(v_branches))) AS item
      FROM public.incharges i
      WHERE EXISTS(SELECT 1 FROM regexp_split_to_table(coalesce(i.branch::text,''),',') b(name) WHERE btrim(b.name)=ANY(v_branches))
      ORDER BY (to_jsonb(i)->>'created_at') DESC NULLS LAST,i.id LIMIT 2001
    ) r;
  END IF;
  IF greatest(jsonb_array_length(v_students),jsonb_array_length(v_apps),jsonb_array_length(v_att),
    jsonb_array_length(v_notices),jsonb_array_length(v_branch_rows),jsonb_array_length(v_staff))>2000 THEN
    RETURN jsonb_build_object('ok',false,'code','too-many-records');
  END IF;
  RETURN jsonb_build_object('ok',true,'role',v_account.dashboard_role,'branchNames',to_jsonb(v_branches),
     'todayDate',v_today,'students',v_students,'applications',v_apps,'attendance',v_att,
     'notices',v_notices,'branches',v_branch_rows,'incharges',v_staff);
END;
$$;
REVOKE ALL ON FUNCTION public.pss_dashboard_recovery(text,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.pss_dashboard_recovery(text,text) TO service_role;

-- Validate all four server contracts before commit. No live account or OTP is used.
DO $verify$
DECLARE sig text;
BEGIN
 FOREACH sig IN ARRAY ARRAY['public.pss_auth_action(jsonb)','public.pss_attendance_action(text,jsonb)',
   'public.pss_dashboard_recovery(text,text)','public.pss_portal_action(text,jsonb)'] LOOP
   IF to_regprocedure(sig) IS NULL OR NOT has_function_privilege('service_role',sig,'EXECUTE')
      OR has_function_privilege('anon',sig,'EXECUTE') OR has_function_privilege('authenticated',sig,'EXECUTE')
   THEN RAISE EXCEPTION 'Incorrect server permissions for %',sig; END IF;
 END LOOP;
 IF public.pss_auth_action('{"action":"session"}'::jsonb)->>'authenticated' IS DISTINCT FROM 'false'
   OR public.pss_dashboard_recovery(NULL,'dashboard')->>'code' IS DISTINCT FROM 'not-authenticated'
   OR public.pss_portal_action(NULL,'{"action":"student-profile","data":{}}'::jsonb)->>'code' IS DISTINCT FROM 'not-authenticated'
 THEN RAISE EXCEPTION 'Anonymous session check failed. Transaction cancelled.'; END IF;
END;
$verify$;
NOTIFY pgrst, 'reload schema';
COMMIT;

-- Final result only contains aggregate counts. Zero approved accounts for a role
-- means approval is still needed. The server keys and SMTP are set in Vercel.
WITH active AS (
 SELECT a.principal_id,a.dashboard_role,a.account_version
 FROM pss_face_private.auth_accounts a JOIN pss_face_private.principals p ON p.id=a.principal_id
 WHERE a.enabled AND p.enabled AND pss_face_private.auth_identity_valid(p.auth_subject,p.kind,p.student_id,a.dashboard_role,a.email)
), scoped AS (
 SELECT a.principal_id,a.dashboard_role,d.branch_name FROM active a
 JOIN pss_face_private.dashboard_read_grants d USING (principal_id,account_version)
 JOIN pss_face_private.attendance_branch_grants g ON g.principal_id=a.principal_id AND g.branch_name=d.branch_name AND g.can_view
)
SELECT 'installed' AS portal_sql,
 (SELECT count(*) FROM public.students) AS students,
 (SELECT count(*) FROM public.attendance) AS attendance,
 (SELECT count(*) FROM public.attendance_faces) AS faces,
 (SELECT count(*) FROM public.applications) AS applications,
 (SELECT count(DISTINCT principal_id) FROM scoped WHERE dashboard_role='chairman') AS chairmen_ready,
 (SELECT count(DISTINCT branch_name) FROM scoped WHERE dashboard_role='chairman') AS chairman_branches,
 (SELECT count(DISTINCT principal_id) FROM scoped WHERE dashboard_role='super_incharge') AS super_incharges_ready,
 (SELECT count(DISTINCT principal_id) FROM scoped WHERE dashboard_role='branch_incharge') AS branch_incharges_ready,
 (SELECT count(*) FROM active WHERE dashboard_role='student') AS students_approved;
