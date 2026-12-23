-- FILE: rls_security_check.sql
-- Automated verification probe confirming RLS & constraint enforcement on STF tables.
-- Intended to run inside a transaction that rolls back cleanly.

BEGIN;

-- 1. Verify RLS is enabled on sensitive tables
DO $$
DECLARE
  missing_rls INT;
BEGIN
  SELECT COUNT(*) INTO missing_rls
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relname IN ('student_profiles', 'attendance_records', 'ge_grades', 'audit_logs')
    AND NOT c.relrowsecurity;

  IF missing_rls > 0 THEN
    RAISE EXCEPTION 'SECURITY_FAIL: % core table(s) missing ENABLE ROW LEVEL SECURITY', missing_rls;
  END IF;
END $$;

-- 2. Verify GE rubric boundary CHECK constraint rejects score > 100
DO $$
BEGIN
  BEGIN
    INSERT INTO ge_grades (group_id, student_id, rubric_score, graded_by)
    VALUES (
      'gggg1111-1111-1111-1111-111111111111',
      'aaaa1111-1111-1111-1111-111111111111',
      105.00,
      '22222222-2222-2222-2222-222222222222'
    );
    RAISE EXCEPTION 'CONSTRAINT_FAIL: Out-of-bounds rubric_score 105.00 was accepted';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'PASS: rubric_score > 100 rejected by CHECK constraint';
  END;
END $$;

-- 3. Verify attendance idempotency UNIQUE key blocks duplicate syncs
DO $$
BEGIN
  INSERT INTO attendance_records (event_id, student_id, source, sync_idempotency_key)
  VALUES ('eeee1111-1111-1111-1111-111111111111', 'aaaa2222-2222-2222-2222-222222222222', 'GOOGLE_SHEETS_SYNC', 'test-idem-key-001');

  BEGIN
    INSERT INTO attendance_records (event_id, student_id, source, sync_idempotency_key)
    VALUES ('eeee1111-1111-1111-1111-111111111111', 'aaaa2222-2222-2222-2222-222222222222', 'GOOGLE_SHEETS_SYNC', 'test-idem-key-001');
    RAISE EXCEPTION 'IDEMPOTENCY_FAIL: Duplicate sync_idempotency_key allowed';
  EXCEPTION WHEN unique_violation THEN
    RAISE NOTICE 'PASS: duplicate sync_idempotency_key blocked cleanly';
  END;
END $$;

ROLLBACK;
