# Full STF Platform (Next.js + Supabase + QR/GE) — Living Engineering Blueprint (v1.0.0)

- **Archetype**: Full-Stack App
Exported: 2026-12-22T19:46:11.176Z

## Omitted as N/A (Full-Stack App)

- **07. Deep Specs & Research** — Full-stack operational platform needs schema, RLS, Scrum, and E2E specs rather than academic research deep specs.

---

# Full STF Platform (Next.js + Supabase + QR/GE) (v1.0.0) — UI Layout & 60-30-10 Color System

- **Aesthetic**: Dual-Theme Operational Console
- **Typography**: `Manrope` + `JetBrains Mono`
- **Layout Summary**: Fixed 256px sidebar paired with a 3-zone top breadcrumb bar and single-elevation workspace grids for Live QR Check-In (with earcon toggle), Student Profiling, Event Archiving, GE Rubric Grading, and Admin Cascade Soft-Delete.

## Color Tokens

| Role | Token | Light | Dark | Contrast | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 60% Canvas | `--bg-canvas` | `#F4F6F9` | `#0B1120` | Base | App shell backdrop with @custom-variant dark |
| 30% Surface | `--bg-surface` | `#FFFFFF` | `#111827` | 1px hairline | Sidebar, QR scanner panel, GE rubric tables |
| Primary Ink | `--text-primary` | `#0F172A` | `#F8FAFC` | 15.4:1 AAA | Student names, event titles, rubric scores |
| Muted Ink | `--text-muted` | `#475569` | `#94A3B8` | 6.9:1 AA | Breadcrumbs, audit timestamps, separators |
| 10% Accent | `--accent-primary` | `#0F766E` | `#14B8A6` | 5.5:1 AA | Scan QR, Submit Grade, Approve Role CTAs |

```css
[data-project="02_full_stf_system"] {
  --bg-canvas: #F4F6F9; /* dark: #0B1120 */
  --bg-surface: #FFFFFF; /* dark: #111827 */
  --text-primary: #0F172A; /* dark: #F8FAFC */
  --text-muted: #475569; /* dark: #94A3B8 */
  --accent-primary: #0F766E; /* dark: #14B8A6 */
}
```

---

# Full STF Platform (Next.js + Supabase + QR/GE) (v1.0.0) — Folderbase, Tech Stack & Setup Guide

- **SDLC Model**: 4-Sprint Agile Scrum (8 Weeks)

## Scaffold Folderbase
```text
projects/02_full_stf_system/
├── SKILL.md
├── ARCHITECTURE_AND_SETUP.md
├── SCHEMA_AND_UI_SPEC.md
├── SCRUM_AND_TESTING_GUIDE.md
├── diagrams/stf_architecture.drawio
└── scaffold/
    ├── vitest.config.ts
    ├── playwright.config.ts
    ├── supabase/
    │   ├── migrations/
    │   │   ├── 001_stf_core_schema.sql
    │   │   └── 002_stf_rls_audit_softdelete.sql
    │   ├── seed.sql
    │   └── tests/rls_security_check.sql
    ├── bruno_qr_api/
    │   ├── bruno.json
    │   ├── sync_qr_scan_success.bru
    │   └── sync_qr_duplicate_idempotent.bru
    └── src/
        ├── types/stf.ts
        ├── lib/validations/stf.schema.ts
        ├── lib/services/*.service.ts
        ├── lib/actions/stf.actions.ts
        └── app/api/qr/sync/route.ts
```

## Tech Stack Matrix

| Layer | Packages & Tools | Responsibility |
| :--- | :--- | :--- |
| App Framework | `Next.js 15, React 19, TypeScript, Tailwind CSS v4` | Dashboard shell, Server Actions, /api/qr/sync webhook |
| Database & Auth | `Supabase PostgreSQL, RLS Policies, SQL Triggers` | 3NF core entities, RBAC, append-only audit_logs |
| Validation & Mail | `Zod, Resend / SMTP, Web Crypto SHA-256` | Opaque QR token hashing & multi-purpose QR email dispatch |
| Testing Pyramid | `Vitest, Bruno CLI, SQL RLS Probes, Playwright` | Unit, API contract idempotency, DB security, E2E flows |

## Step-by-Step Setup Sequence
- [ ] **01. Apply Supabase Schema & RLS** — Creates 9 core 3NF tables, audit triggers, and reporting views.
  ```bash
  supabase db push && psql "$DATABASE_URL" -f scaffold/supabase/seed.sql
  ```
- [ ] **02. Run RLS & Constraint Probe** — Verifies RLS flags, rubric 0..100 CHECK, and sync_idempotency_key uniqueness.
  ```bash
  psql "$DATABASE_URL" -f scaffold/supabase/tests/rls_security_check.sql
  ```
- [ ] **03. Configure .env.local Secrets** — Bind Google Sheets QR_Attendance_Buffer Apps Script HMAC secret.
  ```bash
  Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, QR_SYNC_HMAC_SECRET
  ```
- [ ] **04. Run Unit, Bruno & E2E Suites** — Validates /api/qr/sync 200/401/idempotency and full user journeys.
  ```bash
  npx vitest run && npx @usebruno/cli run scaffold/bruno_qr_api --env local && npx playwright test
  ```

---

# Full STF Platform (Next.js + Supabase + QR/GE) (v1.0.0) — Database Schema & Migrations

- **Engine**: Supabase PostgreSQL 15+ (3NF OLTP + Audit Triggers + RLS)
- **Design Pattern**: Opaque SHA-256 QR Tokens + Soft Delete (deleted_at) + Reporting Views

## Entities & Constraints

| Table / Tab | Keys | Integrity & Security | Responsibility |
| :--- | :--- | :--- | :--- |
| `app_users` | `PK: user_id (UUID)` | `role IN (STUDENT, GROUP_LEAD, GE_GRADER, AUDITOR, ADMIN)` | RBAC identity registry |
| `student_profiles` | `PK: student_id | FK: user_id` | `UNIQUE student_no, RLS enabled` | Academic profile directory |
| `qr_tokens` | `PK: qr_id | FK: student_id` | `UNIQUE token_hash (SHA-256)` | Multi-purpose & attendance QR credentials |
| `events & attendance_records` | `PK: event_id, attendance_id` | `UNIQUE (event_id, student_id), UNIQUE sync_idempotency_key` | Idempotent native + Sheets QR check-in |
| `groups & ge_grades` | `PK: group_id, grade_id` | `CHECK (rubric_score BETWEEN 0 AND 100)` | Team rosters & rubric grading |
| `audit_logs & event_archives` | `PK: audit_id, archive_id` | `Append-only SQL trigger + frozen snapshot_json` | Compliance ledger & archived terms |

## Primary Schema Guardrail Snippet
```sql
CREATE TABLE IF NOT EXISTS attendance_records (
  attendance_id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id              UUID NOT NULL REFERENCES events(event_id),
  student_id            UUID NOT NULL REFERENCES student_profiles(student_id),
  source                TEXT NOT NULL CHECK (source IN ('NATIVE_SCANNER', 'GOOGLE_SHEETS_SYNC')),
  sync_idempotency_key  TEXT UNIQUE NOT NULL,
  scanned_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (event_id, student_id)
);
```

---

# Full STF Platform (Next.js + Supabase + QR/GE) (v1.0.0) — Git Issuing & Agile Scrum Backlog

## Sprint Tickets (6 stories)

| Ticket ID | Sprint | Role | Pts | Story Title | Linked Test |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `S1-DBA-01` | Sprint 1: Core & Auth (Wk 1-2) | `DBA` | 5 | Apply 001_stf_core_schema.sql and 002_stf_rls_audit_softdelete.sql | `supabase/tests/rls_security_check.sql` |
| `S1-DEV-01` | Sprint 1: Core & Auth (Wk 1-2) | `DEV` | 3 | Implement Supabase Auth flows & RBAC Role Switcher | `tests/auth.spec.ts` |
| `S1-UIX-01` | Sprint 1: Core & Auth (Wk 1-2) | `UIX` | 3 | Build 60-30-10 DashboardShell with Light/Dark tokens | `Playwright a11y check` |
| `S2-DEV-01` | Sprint 2: Profiling & Multi-QR (Wk 3-4) | `DEV` | 5 | Implement Student Profiling upsert & opaque SHA-256 QR generator | `vitest/qrToken.test.ts` |
| `S3-DEV-01` | Sprint 3: QR Attendance & Archive (Wk 5-6) | `DEV` | 5 | Build /api/qr/sync idempotent Sheets buffer endpoint | `bruno_qr_api/*.bru` |
| `S4-TST-01` | Sprint 4: Groups, GE & Audit (Wk 7-8) | `TST` | 5 | Full Playwright E2E Suite & Vercel Production Gate | `playwright/e2e.spec.ts` |

## Bulk GitHub Issue Import
```bash
python3 scripts/scrum/import_github_issues.py --project 02_full_stf_system --apply
```

---

# Full STF Platform (Next.js + Supabase + QR/GE) (v1.0.0) — Testing, CI/CD & Deployment Runbook

## Environment Variables Contract

| Variable | Scope | Purpose |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Client & Server | Supabase API URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Server Only | Privileged server actions & webhook sync |
| `QR_SYNC_HMAC_SECRET` | Server + Apps Script | Verifies x-sync-signature header on /api/qr/sync |
| `RESEND_API_KEY` | Server Only | Multi-purpose QR & GE grade email alerts |

## Release Gates & Rollback Checklist
- [ ] **CI Typecheck, Vitest & Bruno Gate**: `GitHub Actions ci-cd.yml green on PR to develop/main` (Rollback: Block merge via branch protection)
- [ ] **Staging Migration & RLS Check**: `supabase db push && psql -f rls_security_check.sql` (Rollback: supabase migration repair + restore snapshot)
- [ ] **Vercel Production Promotion**: `vercel --prod && npx playwright test against staging` (Rollback: Instant rollback to prior Vercel deployment alias)

## Multi-Layer Testing Pyramid

| Layer | Tools | Target | Verification Scope |
| :--- | :--- | :--- | :--- |
| 01. Static & Schema Checks | `TypeScript (tsc), SQL grep, MV3 JSON check` | Every commit & PR | Zero syntax errors, RLS/status+stamp columns, manifest_version === 3 |
| 02. Unit & Algorithm Tests | `Vitest (TS), Pytest (Python)` | Reranker, CART tree, Seat Quota, Budget views | 20-seat cap, NDCG/ILD math, MFCC->class F1, Best/Worst PHP variance |
| 03. API Contract Tests | `Bruno CLI (.bru collection)` | POST /api/qr/sync, /api/telemetry, /api/expenses | HMAC 200, idempotency skip, HTTP 403 server-side RBAC refusal |
| 04. Database & Privacy Probes | `PostgreSQL transaction suite` | STF RLS, Star Schema, Hope ERP status/stamp | User cannot read Inactive rows, zero raw PII, FK integrity |
| 05. End-to-End & Accessibility | `Playwright + axe-core` | Web apps & unpacked MV3 extension | Role flows, AudioWorklet safety, WCAG AA >= 4.5:1, keyboard nav |

---

# Full STF Platform (Next.js + Supabase + QR/GE) (v1.0.0) — Data Collection & Readiness Checklist

- [ ] **Core Data & Assets** (Blocking) — Official student roster & program sections export · `CSV matching student_profiles schema`
- [ ] **Core Data & Assets** (Blocking) — GE grading rubric weights & score bounds (0–100) · `Department PDF / rubric spreadsheet`
- [ ] **External Accounts & Env** (Blocking) — Supabase project URL, service key & QR_SYNC_HMAC_SECRET · `.env.local + Apps Script properties`
- [ ] **External Accounts & Env** (Optional) — Resend / SMTP verified sender domain · `DNS TXT/DKIM + RESEND_API_KEY`
- [ ] **Validation & Benchmarks** (Optional) — Historical event archive sample (1 closed term) · `JSON / CSV for archive freeze test`


---

## Context Delta & Version Ledger

### CD-002: Baseline STF 3NF Schema, RLS Audit & Bruno QR Contract
- **Project**: `02_full_stf_system` · **Bump**: `v0.9.0 -> v1.0.0` (MINOR) · **Status**: `VERIFIED` (2/2 checks)
- **Recorded**: 2026-12-18 05:21 UTC
- **Incoming Context**: Provisioned Supabase core schema, RLS probes, seed fixtures, Sheets QR buffer HMAC sync, and 4-sprint Scrum backlog.
- **Flagged Verification Gates**:
  - [x] **DB Schema & RLS**: PostgreSQL RLS Isolation & Constraint Probe (`psql "$DATABASE_URL" -f scaffold/supabase/tests/rls_security_check.sql`)
  - [x] **DB Schema & RLS**: Bruno QR Sync Idempotency & HMAC Contract Suite (`npx @usebruno/cli run scaffold/bruno_qr_api --env local`)

---

# Full STF Platform (Next.js + Supabase + QR/GE) (v1.0.0) — Pre-Build Clarification Gate

- **Overall Readiness:** `BLOCKED`
- **Commit Count:** 0 · **Expiry Policy:** 5 commits (benchmark=true, release=true)
- **Open Red Blockers:** 7 · **Expired Re-Audits:** 0 · **Active Overrides:** 0

---

### [BLOCKED] (RED) Problem & Wonder Grounding
**Q:** What exact friction event triggers a user to open Full STF Platform (Next.js + Supabase + QR/GE), measured in time, money, or cognitive energy lost today?
- **Target:** Name the persona, trigger situation, current workaround, and numeric cost (e.g., "15 min/day manual copy-paste").
- **Answer:** _UNANSWERED_
- **Human Verified:** No

### [BLOCKED] (AMBER) Problem & Wonder Grounding
**Q:** Which parts of this problem must stay deterministic scripts (no LLM / no AI generation)?
- **Target:** List 2+ deterministic tasks (e.g., schema validation, SQL sums, date math, rule-based audio pack mapping).
- **Answer:** _UNANSWERED_
- **Human Verified:** No

### [BLOCKED] (RED) Logic Flow & Edge Cases
**Q:** Trace the exact Step 1 -> Step 2 -> Step 3 happy path from input event to stored/rendered state.
- **Target:** Write the concrete input payload, validation step, state mutation/transform, and exact output/error.
- **Answer:** _UNANSWERED_
- **Human Verified:** No

### [BLOCKED] (RED) Logic Flow & Edge Cases
**Q:** What are the 3 nastiest failure or edge cases (empty state, malformed input, duplicate submit, offline, rate limit) and the exact recovery UI/code?
- **Target:** Pair each edge case with its HTTP status, fallback state, or user-visible error message (no silent catch blocks).
- **Answer:** _UNANSWERED_
- **Human Verified:** No

### [BLOCKED] (RED) Architecture & Data Boundaries
**Q:** What is the data sovereignty class (local-only, synthetic, public, or private/IRB/HIPAA) and hard boundary rule?
- **Target:** Declare exact storage location, PII handling (hash/omit/encrypt), and any forbidden data/generation rules.
- **Answer:** _UNANSWERED_
- **Human Verified:** No

### [READY] (AMBER) Architecture & Data Boundaries
**Q:** Which repository-local contract file (AGENTS.md / SKILL.md) and git worktree rule isolate agent edits?
- **Target:** Specify primary coder harness, independent PR auditor harness, and branch/worktree naming pattern.
- **Answer:** Repo-local AGENTS.md + SKILL.md; one git worktree per tracker ticket; independent second model runs PR diff audit before merge.
- **Human Verified:** Yes

### [BLOCKED] (RED) Visual Look & Ergonomics
**Q:** Down to pixel/token level, what exact look, layout grid, contrast, and typography do you want (and what visual slop do you ban)?
- **Target:** State hex tokens (60-30-10), display/mono fonts, max column count, light/dark parity, and 2 banned motifs.
- **Answer:** _UNANSWERED_
- **Human Verified:** No

### [BLOCKED] (AMBER) Visual Look & Ergonomics
**Q:** How do you handle mobile (390px) vs. desktop (1440px), keyboard focus rings, and non-color state labels?
- **Target:** Specify responsive collapse rule, sticky height cap (<=15% mobile), and text labels paired with status colors.
- **Answer:** _UNANSWERED_
- **Human Verified:** No

### [BLOCKED] (RED) Verification & Human Ownership
**Q:** What exact mutation test, fuzz/property test, and numeric benchmark gate must pass before you call v1 done?
- **Target:** Name the exact CLI command (stryker/mutmut/PITest + fuzz seed path) and pass threshold (e.g., >= 75% mutation score, p95 < 100ms).
- **Answer:** _UNANSWERED_
- **Human Verified:** No

### [BLOCKED] (RED) Verification & Human Ownership
**Q:** What single plain-English sentence explains how your core module works—and how will you use agent wait time without doomscrolling?
- **Target:** Write the one-sentence architectural mental model plus the doc/spec you will read during agent runs.
- **Answer:** _UNANSWERED_
- **Human Verified:** No
