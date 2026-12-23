# Project 2: Full STF System — Architecture, Logic Flow & Setup Guide

## 1. System-Wide Logic Flow & Subsystems

The Full STF platform integrates six operational subsystems inside a **Next.js + Supabase** modular architecture while maintaining a **Google Sheets + Bruno-tested** sync bridge for rapid QR field attendance:

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ 1. AUTH, RBAC & ADMIN AUDITING SUBSYSTEM                                     │
│ [Supabase Auth] ──► [Next.js Middleware] ──► [Role Guard & Role Switcher]    │
│   • Roles: STUDENT | GROUP_LEAD | GE_GRADER | AUDITOR | ADMIN                │
│   • Audit Triggers (002_audit.sql) + Cascade Soft-Delete Preview             │
└────────────────────────────────────┬─────────────────────────────────────────┘
                                     │
         ┌───────────────────────────┼───────────────────────────┐
         ▼                           ▼                           ▼
┌─────────────────────┐  ┌──────────────────────┐  ┌───────────────────────────┐
│ 2. PROFILING &      │  │ 3. QR ATTENDANCE &   │  │ 4. GROUPS & GE GRADING    │
│    MULTI-QR EMAIL   │  │    EVENT ARCHIVING   │  │    & NOTIFICATIONS        │
│ • Intake Form       │  │ • Direct Camera Scan │  │ • Team Roster Assignment  │
│ • Issue Opaque QR   │  │ • OR Google Sheet    │  │ • Rubric Grading Engine   │
│   via Email Service │  │   Buffer -> Sync API │  │ • In-App + Email Alerts   │
│ • Student Profile   │  │   (Bruno-Tested)     │  │ • Archive Completed Terms │
└─────────────────────┘  └──────────────────────┘  └───────────────────────────┘
```

---

## 2. Placeholder Folderbase & Logic Flow Per File (Adapted from Modular SCRUM Template)

```text
02_full_stf_system/
├── SKILL.md                                     # AI rules: RLS, soft-delete, QR security, Bruno tests
├── ARCHITECTURE_AND_SETUP.md                    # System flow, folderbase, Supabase/Vercel/Bruno setup
├── SCHEMA_AND_UI_SPEC.md                        # PostgreSQL DDL, RLS/Audit rules & 60-30-10 UI spec
├── SCRUM_AND_TESTING_GUIDE.md                   # 4-Sprint modular backlog, GitHub issue script, CI/CD
├── diagrams/
│   └── stf_architecture.drawio                  # Importable Draw.io XML diagram
└── scaffold/
    ├── supabase/migrations/
    │   ├── 001_stf_core_schema.sql              # Users, roles, profiles, QR tokens, events, GE tables
    │   └── 002_stf_rls_audit_softdelete.sql     # RLS policies, audit triggers, soft-delete RPC
    ├── bruno_qr_api/
    │   ├── bruno.json                           # Bruno collection config for QR & Attendance API
    │   ├── sync_qr_scan_success.bru             # Happy-path Sheets -> Next.js QR sync contract test
    │   └── sync_qr_duplicate_idempotent.bru     # Idempotency & unauthorized signature test
    └── src/
        ├── types/stf.ts                         # Domain entities: StudentProfile, QrToken, Event, GEGrade
        ├── lib/
        │   ├── validations/stf.schema.ts        # Zod-style input contracts for QR, Profiling & GE
        │   ├── services/
        │   │   ├── qrAttendance.service.ts      # Token hash verification, idempotent scan & Sheets sync
        │   │   ├── profilingEmail.service.ts    # Profile upsert + multi-purpose QR generation & email
        │   │   ├── geGrading.service.ts         # Team assignment, rubric scoring & notification dispatch
        │   │   └── archiveAudit.service.ts      # Event archiving, cascade preview & soft-delete helper
        │   └── actions/
        │       └── stf.actions.ts               # Auth-checked Server Action handlers -> Services
        └── app/
            ├── api/qr/sync/route.ts             # Webhook endpoint for Google Sheets QR buffer
            └── dashboard/
                ├── attendance/page.tsx          # Live QR scanner + Sheets sync status + earcon toggle
                ├── profiling/page.tsx           # Student profile registry + QR reissue action
                ├── events/archive/page.tsx      # Historical archived events & exportable attendance views
                ├── ge/grading/page.tsx          # Group rosters, GE rubric grading & notifications
                └── admin/audit/page.tsx         # Role rights manager, audit log viewer & cascade delete
```

---

## 3. Step-by-Step Setup & Deployment Guide

### Step 1: Supabase Project & Migrations
1. Create a Supabase project and capture `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` (server-only).
2. Run `001_stf_core_schema.sql` and `002_stf_rls_audit_softdelete.sql` via Supabase CLI (`supabase db push`).
3. Verify RLS enforcement immediately using `rls-security-check` integration tests (confirm `ANON` and unprivileged `STUDENT` sessions cannot read other students' profiles or mutate `audit_logs`).

### Step 2: QR Google Sheets Buffer & Bruno API Testing
1. Configure a lightweight field Google Sheet (`QR_Attendance_Buffer`) with columns `(scan_uuid, qr_token_raw, event_code, scanned_at, scanner_station, sync_status)`.
2. Attach an Apps Script trigger or batch button that POSTs rows to Next.js `/api/qr/sync` with `x-sync-signature` HMAC header.
3. Open **Bruno** (`scaffold/bruno_qr_api/`), set environment `BASE_URL=http://localhost:3000`, and run the `.bru` test suite (`bru run`) to validate happy path (`200`), duplicate `scan_uuid` idempotency (`200 skipped`), and invalid HMAC (`401`).

### Step 3: Next.js App & Email QR Dispatch
1. Configure email provider credentials (`RESEND_API_KEY` or SMTP) in `.env.local` (never committed).
2. Deploy to **Vercel** with production Supabase env vars and run `playwright test` against staging before enabling live student email QR issuance.
