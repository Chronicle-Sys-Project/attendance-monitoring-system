-- FILE: 001_stf_core_schema.sql (Placeholder Core Relational Schema)
-- PURPOSE: Defines 3NF transactional tables for Auth/RBAC, Student Profiling & Multi-QR,
--          QR Attendance, Event Archiving, and Groups/Teams & GE Grading.

CREATE TABLE IF NOT EXISTS app_users (
  user_id       UUID PRIMARY KEY,
  email         TEXT UNIQUE NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('STUDENT', 'GROUP_LEAD', 'GE_GRADER', 'AUDITOR', 'ADMIN')),
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  deleted_at    TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS student_profiles (
  student_id    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID UNIQUE REFERENCES app_users(user_id),
  student_no    TEXT UNIQUE NOT NULL,
  full_name     TEXT NOT NULL,
  program       TEXT NOT NULL,
  year_level    SMALLINT NOT NULL,
  deleted_at    TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS qr_tokens (
  qr_id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id    UUID NOT NULL REFERENCES student_profiles(student_id),
  purpose       TEXT NOT NULL CHECK (purpose IN ('MULTI_PURPOSE', 'ATTENDANCE', 'GE_CHECK')),
  token_hash    TEXT UNIQUE NOT NULL, -- SHA-256 of opaque signed QR payload
  emailed_at    TIMESTAMPTZ,
  revoked_at    TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS events (
  event_id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_code    TEXT UNIQUE NOT NULL,
  title         TEXT NOT NULL,
  starts_at     TIMESTAMPTZ NOT NULL,
  status        TEXT NOT NULL CHECK (status IN ('SCHEDULED', 'ACTIVE', 'ARCHIVED')),
  deleted_at    TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS attendance_records (
  attendance_id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id              UUID NOT NULL REFERENCES events(event_id),
  student_id            UUID NOT NULL REFERENCES student_profiles(student_id),
  source                TEXT NOT NULL CHECK (source IN ('NATIVE_SCANNER', 'GOOGLE_SHEETS_SYNC')),
  sync_idempotency_key  TEXT UNIQUE NOT NULL,
  scanned_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (event_id, student_id)
);

CREATE TABLE IF NOT EXISTS event_archives (
  archive_id    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id      UUID UNIQUE NOT NULL REFERENCES events(event_id),
  total_present INTEGER NOT NULL,
  snapshot_json JSONB NOT NULL,
  archived_by   UUID NOT NULL REFERENCES app_users(user_id),
  archived_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS groups (
  group_id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_name    TEXT NOT NULL,
  ge_course     TEXT NOT NULL,
  lead_user_id  UUID REFERENCES app_users(user_id),
  deleted_at    TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS ge_grades (
  grade_id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id      UUID NOT NULL REFERENCES groups(group_id),
  student_id    UUID NOT NULL REFERENCES student_profiles(student_id),
  rubric_score  NUMERIC(5,2) NOT NULL CHECK (rubric_score >= 0 AND rubric_score <= 100),
  graded_by     UUID NOT NULL REFERENCES app_users(user_id),
  remarks       TEXT,
  deleted_at    TIMESTAMPTZ,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  notif_id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id  UUID NOT NULL REFERENCES app_users(user_id),
  title         TEXT NOT NULL,
  body          TEXT NOT NULL,
  read_at       TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
