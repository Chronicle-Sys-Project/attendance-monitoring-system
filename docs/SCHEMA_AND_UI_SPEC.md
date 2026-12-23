# Project 2: Full STF System — Database Schema & UI/Color Specification

## 1. Relational Schema Overview (3NF OLTP + Audit + Views)

| Domain | Core Tables | Key Integrity & Security Rules |
| :--- | :--- | :--- |
| **Auth & RBAC** | `app_users`, `user_roles`, `role_requests`, `audit_logs` | Role-gated RLS policies; `audit_logs` append-only via SQL trigger; soft-delete flags (`deleted_at`) |
| **Profiling & QR** | `student_profiles`, `qr_tokens` | `qr_tokens.token_hash` (SHA-256 unique) issued per student/purpose (`ATTENDANCE`, `GE_CHECK`, `GENERAL`); never expose raw PKs in QR |
| **QR Attendance & Archive** | `events`, `attendance_records`, `event_archives` | `attendance_records.sync_idempotency_key` (`UNIQUE`) prevents duplicate Google Sheet syncs; `event_archives` freezes summary snapshot + attendance manifest |
| **Teams & GE System** | `groups`, `group_members`, `ge_assignments`, `ge_grades`, `notifications` | Rubric score constraints (`0 <= score <= max_score`); grade updates emit row in `notifications` + `audit_logs` |
| **Reporting Views** | `vw_event_attendance_summary`, `vw_ge_group_leaderboard` | Read-only Star-Schema-style SQL views for fast dashboard reporting |

---

## 2. Initial UI Layout & 60-30-10 Color Scheme Specification

Grounded in **HCI Weeks 4–8** (Dix's Global Dialog Structure, Goal-Seeking 4 Questions, Universal Design WCAG AA) and **Anti-Slop Restraint**.

### Color System Tokens (Dual-Theme Light/Dark Compatible)
| Role | Light Token | Dark Token | Usage |
| :--- | :--- | :--- | :--- |
| **60% Canvas** | `#F4F6F9` | `#0B1120` | App shell backdrop (`@custom-variant dark` enabled) |
| **30% Surface** | `#FFFFFF` | `#111827` | Sidebar, tables, grading panels (`1px solid #E2E8F0` / `#1E293B`) |
| **Primary Ink** | `#0F172A` | `#F8FAFC` | Headings, student names, rubric totals |
| **Muted Ink** | `#475569` | `#94A3B8` | Metadata (`·` separated), timestamps, breadcrumb trails |
| **10% Accent** | `#0F766E` | `#14B8A6` | Deep Emerald-Teal strictly for primary CTAs (`Scan QR`, `Submit Grade`, `Approve Role`) |
| **Semantic Pairs** | `#15803D` / `#B45309` / `#B91C1C` | `#4ADE80` / `#FBBF24` / `#F87171` | Always paired with explicit icon + label (`Checked In`, `Pending Sync`, `Revoked`) |

### Typography & Layout Wireframe
- **Fonts**: `Manrope` (display & prose) + `JetBrains Mono` (`tabular-nums` for Student IDs, QR timestamps, grades, and audit sequence numbers).
- **Dashboard Shell (Sidebar + 3-Zone Top Bar)**:

```
┌──────────────────┬─────────────────────────────────────────────────────────┐
│ STF Platform     │ Attendance  ·  Profiling  ·  Events  ·  GE  ·  Audit    │
├──────────────────┼─────────────────────────────────────────────────────────┤
│                  │                                                         │
│  [Sidebar Nav]   │  PAGE HEADER (Goal-Seeking: Where am I + Primary CTA)   │
│  • Overview      │  Event: General Assembly 2026 · Active · [ Sync Sheet ] │
│  • QR Check-In   │                                                         │
│  • Profiles & QR ├─────────────────────────────────────────────────────────┤
│  • Event Archive │  MAIN WORKSPACE (Single Elevation, Clean Hairlines)     │
│  • Groups & GE   │  ┌──────────────────────┐ ┌───────────────────────────┐ │
│  • Admin Audit   │  │ QR Camera / Manual   │ │ Recent Scans (Tabular)    │ │
│                  │  │ Input (Auto-Focus)   │ │ STU-104 · 08:14 · Synced  │ │
│                  │  │ [ Mute Earcon: Off ] │ │ STU-219 · 08:15 · Pending │ │
│                  │  └──────────────────────┘ └───────────────────────────┘ │
└──────────────────┴─────────────────────────────────────────────────────────┘
```
