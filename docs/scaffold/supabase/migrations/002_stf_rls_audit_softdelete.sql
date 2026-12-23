-- FILE: 002_stf_rls_audit_softdelete.sql (Placeholder Security, Audit & Views Migration)
-- PURPOSE: Enforces Row-Level Security (RLS), automatic audit triggers, cascade-safe
--          soft-delete RPCs, and analytical reporting views.

CREATE TABLE IF NOT EXISTS audit_logs (
  audit_id      BIGSERIAL PRIMARY KEY,
  table_name    TEXT NOT NULL,
  record_id     TEXT NOT NULL,
  action        TEXT NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
  actor_id      UUID,
  old_data      JSONB,
  new_data      JSONB,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- LOGIC FLOW:
-- 1. Enable RLS on all core tables (`app_users`, `student_profiles`, `qr_tokens`,
--    `events`, `attendance_records`, `event_archives`, `groups`, `ge_grades`, `notifications`).
-- 2. SELECT policies filter `deleted_at IS NULL` for non-auditor roles;
--    `STUDENT` sees only own `student_profiles`, `qr_tokens`, `attendance_records`, `ge_grades`.
-- 3. UPDATE policies supporting soft-delete include explicit `WITH CHECK` clauses for ADMIN/AUDITOR.
-- 4. Attach AFTER INSERT OR UPDATE OR DELETE trigger `fn_stamp_audit_log()` to core tables.
-- 5. Expose `rpc_soft_delete_preview(target_table, target_id)` returning child counts for CascadeDeleteModal.

ALTER TABLE student_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE ge_grades ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE VIEW vw_event_attendance_summary AS
SELECT
  e.event_id,
  e.event_code,
  e.title,
  e.status,
  COUNT(a.attendance_id) AS present_count
FROM events e
LEFT JOIN attendance_records a ON a.event_id = e.event_id
WHERE e.deleted_at IS NULL
GROUP BY e.event_id, e.event_code, e.title, e.status;
