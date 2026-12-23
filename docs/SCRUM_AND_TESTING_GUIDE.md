# Project 2: 4-Sprint Scrum Backlog, Git Issuing & Testing Playbook

Modeled directly after your `john-patrick-narvasa-scrum_3bscs2` modular template (`DBA`, `DEV`, `UIX`, `TST`, `SM` roles across 4 two-week sprints), adapted to the **Full STF System**.

---

## 1. 4-Sprint Modular Roadmap (8 Weeks)

| Sprint | Weeks | Core Subsystem Deliverables | Verification Gate |
| :--- | :--- | :--- | :--- |
| **Sprint 1: Core & Auth** | Wk 1–2 | `001_stf_core_schema.sql`, Auth flows (login/reset), Role Switcher, DashboardShell, `audit_logs` trigger | `rls-security-check` passes; Auth E2E passes |
| **Sprint 2: Profiling & Multi-QR** | Wk 3–4 | Student Profiling forms, `qr_tokens` hashing, Multi-purpose QR Email Dispatcher, Profile Manager | Vitest Zod + QR token uniqueness unit tests |
| **Sprint 3: QR Attendance & Archive** | Wk 5–6 | Live QR Scanner UI + Google Sheets Buffer Sync (`/api/qr/sync`), Event Archiving & Cascade Soft-Delete | **Bruno `.bru` contract suite** passes (`200`, idempotency, `401`) |
| **Sprint 4: Groups, GE & Audit** | Wk 7–8 | Team Assignments, GE Rubric Grading, Notifications, Admin Rights & Audit Viewer, Reports Charts | Full Playwright E2E + CI/CD green build |

---

## 2. GitHub Issue & Branching Convention (Automation Ready)

- **Ticket ID Format**: `S<sprint>-<ROLE>-<num>` (e.g., `S3-DEV-02: Implement idempotent Google Sheets QR sync endpoint`).
- **Role Tags**: `DBA` (SQL/RLS/Migrations), `DEV` (Actions/Services/APIs), `UIX` (Components/Accessibility), `TST` (Vitest/Bruno/Playwright), `SM` (Docs/CI/Sprint Backlog).
- **Issue Template Fields**: `User Story`, `Acceptance Criteria`, `HCI / Security Check`, `Linked Test File`.
- **Automation Scripts**: Keep `sprint_backlog.xlsx` + Python `import-issues.py` compatible by maintaining columns `(issue_id, sprint, week, role_label, title, body, acceptance_criteria)`.

---

## 3. Thorough Testing & CI/CD Pyramid

1. **Unit Tests (Vitest)**: Test Zod validation (`stf.schema.ts`), QR token hashing, GE weighted score calculations, and soft-delete dependency checks.
2. **API Contract Tests (Bruno / Postman)**: Run `bru run scaffold/bruno_qr_api --env local` in CI against `/api/qr/sync` to verify idempotency and HMAC authentication.
3. **Database Security Tests (RLS Bypass Check)**: Execute automated SQL/client probes verifying a `STUDENT` JWT cannot `SELECT` another student's PII or `UPDATE` `ge_grades`.
4. **End-to-End Tests (Playwright)**: Cover Auth -> Issue Student QR -> Sync QR Attendance -> Grade GE Group -> Archive Event -> Admin Cascade Soft-Delete Preview.
