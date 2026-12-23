-- FILE: seed.sql (Idempotent Development & QA Seed Fixtures for STF System)
-- Run after 001_stf_core_schema.sql and 002_stf_rls_audit_softdelete.sql

INSERT INTO app_users (user_id, email, role, is_active) VALUES
  ('11111111-1111-1111-1111-111111111111', 'admin.stf@university.edu', 'ADMIN', TRUE),
  ('22222222-2222-2222-2222-222222222222', 'grader.ge@university.edu', 'GE_GRADER', TRUE),
  ('33333333-3333-3333-3333-333333333333', 'auditor@university.edu', 'AUDITOR', TRUE),
  ('44444444-4444-4444-4444-444444444444', 'juan.delacruz@student.edu', 'STUDENT', TRUE),
  ('55555555-5555-5555-5555-555555555555', 'maria.santos@student.edu', 'STUDENT', TRUE)
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO student_profiles (student_id, user_id, student_no, full_name, program, year_level) VALUES
  ('aaaa1111-1111-1111-1111-111111111111', '44444444-4444-4444-4444-444444444444', '2026-00104', 'Juan Dela Cruz', 'BSCS', 3),
  ('aaaa2222-2222-2222-2222-222222222222', '55555555-5555-5555-5555-555555555555', '2026-00219', 'Maria Santos', 'BSCS', 3)
ON CONFLICT (student_no) DO NOTHING;

INSERT INTO qr_tokens (student_id, purpose, token_hash) VALUES
  ('aaaa1111-1111-1111-1111-111111111111', 'MULTI_PURPOSE', '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92'),
  ('aaaa2222-2222-2222-2222-222222222222', 'ATTENDANCE', '4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a')
ON CONFLICT (token_hash) DO NOTHING;

INSERT INTO events (event_id, event_code, title, starts_at, status) VALUES
  ('eeee1111-1111-1111-1111-111111111111', 'STF-GA-2026', 'STF General Assembly 2026', NOW() + INTERVAL '1 day', 'ACTIVE'),
  ('eeee2222-2222-2222-2222-222222222222', 'STF-ORIENT-2025', 'Freshmen Orientation 2025', NOW() - INTERVAL '180 days', 'ARCHIVED')
ON CONFLICT (event_code) DO NOTHING;

INSERT INTO groups (group_id, group_name, ge_course, lead_user_id) VALUES
  ('gggg1111-1111-1111-1111-111111111111', 'Alpha Research Team', 'GE-ETHICS-101', '22222222-2222-2222-2222-222222222222')
ON CONFLICT (group_id) DO NOTHING;

INSERT INTO ge_grades (group_id, student_id, rubric_score, graded_by, remarks) VALUES
  ('gggg1111-1111-1111-1111-111111111111', 'aaaa1111-1111-1111-1111-111111111111', 94.50, '22222222-2222-2222-2222-222222222222', 'Strong rubric defense and documentation')
ON CONFLICT DO NOTHING;
