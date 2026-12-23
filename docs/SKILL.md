---
name: "full-stf-modular-platform"
description: >-
  AI engineering skill for Project 2 (Full STF System): Next.js App Router,
  Supabase PostgreSQL with strict Row-Level Security (RLS), audit triggers,
  soft-delete cascade RPCs, multi-purpose QR email issuing, Google Sheets QR
  sync tested via Bruno/Postman, GE grading, and 4-sprint Scrum workflows.
---

# Full STF System Skill (`SKILL.md`)

Use this skill whenever designing, migrating, or writing code for the **Combined STF System** (QR Attendance, Student Profiling, Event Archiving, Groups & GE Grading, Auth, and Admin Auditing).

---

## 1. Non-Negotiable Architecture & Security Invariants

1. **Layered Request Pipeline (No DB Queries in UI)**:
   - Every mutation must flow through `UI Component -> Server Action (actions/*.ts) -> Zod Validation (validations/*.ts) -> Service Layer (services/*.ts) -> Supabase Client / RPC`.
   - Never expose `SUPABASE_SERVICE_ROLE_KEY` to client components or bypass RLS inside standard user workflows.
2. **Strict Row-Level Security (RLS) & Audit Stamping**:
   - Every table in `public` must enable RLS (`ENABLE ROW LEVEL SECURITY`) with explicit `SELECT`, `INSERT`, `UPDATE`, and `DELETE` policies.
   - `UPDATE` policies supporting soft deletes (`deleted_at`) must explicitly check `WITH CHECK` permissions so soft-deleting never fails RLS silently or leaks deleted rows.
   - Every core mutation must fire the SQL `audit_logs` trigger recording `(table_name, record_id, action, actor_id, old_data, new_data, timestamp)`.
3. **Soft Delete & Cascade Safety**:
   - Never hard-delete Student Profiles, Events, Event Archives, or GE Grades. Use `soft_delete_rpc` + `CascadeDeleteModal` previews showing affected child records first.
4. **Opaque Multi-Purpose QR Tokens**:
   - Multi-purpose QR codes issued via email for Student Profiling & Attendance must encode a signed/opaque non-guessable token (`qr_token_hash`), never raw sequential student IDs.
5. **Idempotent Google Sheets QR Sync**:
   - The QR Attendance Google Sheets buffer sync endpoint (`/api/qr/sync`) must enforce `sync_idempotency_key` (`scan_uuid`) and be verified with **Bruno / Postman** API contract tests before UI integration.

---

## 2. Stack & Tooling Boundaries

| Subsystem | Stack / Tool | Role |
| :--- | :--- | :--- |
| **Web App & API** | Next.js (App Router), TypeScript, Tailwind CSS | Role-scoped dashboards, Server Actions, `/api/qr/sync` webhook |
| **Database & Auth** | Supabase (PostgreSQL, Auth, RLS, SQL Views, RPCs) | Authoritative OLTP store, RBAC, audit triggers, analytics views |
| **QR Field Buffer & Email** | Google Sheets + Apps Script + Email Service (Resend / Nodemailer) | Optional offline/kiosk QR scan sheet synced idempotently to Supabase; multi-purpose QR email dispatch |
| **API Contract Testing** | **Bruno** (Git-friendly `.bru` collections) / Postman | Automated contract tests for `/api/qr/sync`, auth guards, duplicate scans |
| **Unit, Security & E2E Tests** | Vitest / Jest, RLS Bypass Integration Suite, Playwright | Schema validation, service logic, RLS security checks, end-to-end flows |
| **Project Management** | 4-Sprint Scrum (`DBA`, `DEV`, `UIX`, `TST`, `SM`) + Python GitHub Issue Importer | Modular ticket tracking across 8 weeks with CI/CD & RLS security workflows |

---

## 3. HCI & Universal Design Rules (STF Dashboards)

- **4 Goal-Seeking Cues on Every Page**: Active nav state (*Where am I?*), disabled/enabled primary CTA (*What can I do?*), explicit button verbs + cascade previews (*What happens next?*), and toast + audit snippet (*Where have I been?*).
- **QR Kiosk Multi-Modal Feedback (UD Week 6)**: Attendance scanning provides both visual confirmation (`[Check Icon + "Checked In"]`) and an optional muteable earcon chime (`<100ms` visual flash).
- **Zero-Pill Metadata**: Use unboxed typographic separators (`·`) for student IDs, section codes, and timestamps; keep tabular columns right-aligned (`tabular-nums`).
