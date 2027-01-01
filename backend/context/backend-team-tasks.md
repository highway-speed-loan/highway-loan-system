# Highway Speed Loan — Backend Team Task Allocation

> **Purpose:** Named backend module ownership for **CIS Group 10 (6 team members)** on the Spring Boot backend (`backend/`). Each member owns the **same domain vertical slice** they own in [`frontend/context/frontend-team-tasks.md`](../../frontend/context/frontend-team-tasks.md) so frontend and backend DTOs stay tightly aligned.
> **Current Priority:** Admin Desktop APIs (`A01`–`A21`) first. Mobile-specific endpoints (`M01`–`M26`) will build on these same services in Phase 2.

---

## 1. Team Summary

| # | Index No | Member | Backend Module / Package | Primary Entities | Core API Prefix |
|---|---|---|---|---|---|
| 01 | `22CIS0253` | **D. P. M. M. Dasanayaka** | Auth, Security (JWT/RBAC), Users, Settings & Activity Logs *(+ `common/` foundation)* | `User`, `SystemSetting`, `ActivityLog` | `/api/auth/**`, `/api/admin/users/**`, `/api/admin/settings/**` |
| 02 | `22CIS0264` | **S. S. Bandarigidage** | Customer Management, Photo Upload & Loan Eligibility | `Customer` | `/api/admin/customers/**` |
| 03 | `22CIS0270` | **M. H. B. Premerathna** | Loan Origination, Approvals, Disbursement & Schedules | `LoanRequest`, `Loan`, `InstallmentSchedule` | `/api/admin/loans/**`, `/api/admin/approvals/**` |
| 04 | `22CIS0316` | **S. Keshwin** | Payment Recording, Allocation, Receipts & Reprints | `Payment`, `Receipt` | `/api/admin/payments/**`, `/api/admin/receipts/**` |
| 05 | `22CIS0320` | **K. D. S. Perera** | Overdue Engine, Email/SMS Alerts & Debt Recovery | `OverdueAlert`, `RecoveryCase`, `RecoveryContact` | `/api/admin/overdue/**`, `/api/admin/recovery/**` |
| 06 | `22CIS0323` | **S. W. Marapana** | Dashboard Aggregations, Financial Reports & PDF/Excel Exports | Read-model projections / Report DTOs | `/api/admin/dashboard`, `/api/admin/reports/**` |

---

## 2. Shared Foundation & Flyway Migration Order

To prevent schema and merge conflicts when all 6 members work in parallel, follow this agreed sequence for `src/main/resources/db/migration/`:

| Migration | Owner | Tables / Scope |
|---|---|---|
| `V1__init_auth_users_settings.sql` | Member 01 | `users`, `system_settings`, `activity_logs` |
| `V2__init_customers.sql` | Member 02 | `customers` |
| `V3__init_loans_and_approvals.sql` | Member 03 | `loan_requests`, `loans`, `installment_schedules` |
| `V4__init_payments_and_receipts.sql` | Member 04 | `payments`, `receipts` |
| `V5__init_overdue_and_recovery.sql` | Member 05 | `overdue_alerts`, `recovery_cases`, `recovery_contacts` |
| `V6__seed_demo_data.sql` | Member 01 + Team | Canonical Colombo Branch dev seed (`CUS-001`–`005`, `LN-1043`–`1048`, `PAY-1021-01`–`03`, etc.) |

---

## 3. Detailed Member Assignments

### Member 01 — D. P. M. M. Dasanayaka (`22CIS0253`)
**Package:** `com.highspeedloan.backend.auth` + `com.highspeedloan.backend.common`
**Powers Frontend Screens:** `A01` Login, `A20` User management, `A21` Settings & activity logs

**Core Endpoints:**
- `POST /api/auth/login` — Authenticate username/email + password (BCrypt), return JWT access token + user role & profile.
- `GET /api/auth/me` — Return currently authenticated staff profile.
- `GET /api/admin/users` / `POST /api/admin/users` / `PUT /api/admin/users/{id}` / `PATCH /api/admin/users/{id}/status` — Admin user CRUD and activate/deactivate toggle (`OWNER`, `STAFF`, `DEBT_RECOVERY_OFFICER`).
- `GET /api/admin/settings` / `PUT /api/admin/settings` — Branch & system configuration (default interest rate, Day 4/5 thresholds, SMS gateway URL, backup schedule metadata).
- `GET /api/admin/activity-logs` — Paginated, filterable audit trail of login, approval, payment, and escalation actions.

**Cross-Team Shared Responsibilities (`common/`):**
- Configure **Spring Security** filter chain + `JwtAuthenticationFilter` (`Authorization: Bearer <token>`) + `@EnableMethodSecurity` (`@PreAuthorize`).
- Configure **CORS** for `http://localhost:5173` (exposing `Content-Disposition` for Member 06's file downloads).
- Create shared `GlobalExceptionHandler` (`@RestControllerAdvice`) returning consistent JSON error responses (`status`, `error`, `message`, `fieldErrors`, `timestamp`).
- Provide shared `AuditLogService` so Members 02–06 can record audit events in one call.
- Configure Swagger / SpringDoc OpenAPI Bearer Auth security scheme.

---

### Member 02 — S. S. Bandarigidage (`22CIS0264`)
**Package:** `com.highspeedloan.backend.customer`
**Powers Frontend Screens:** `A03` Customer management, `A04` Customer account, `A05` Add/edit customer

**Core Endpoints:**
- `GET /api/admin/customers` — Search (`q` across name, customer ID, NIC, mobile), filter (`all` | `active_loans` | `eligible`), sort (Customer ID / name / registered date), with active-loan counts.
- `GET /api/admin/customers/{id}` — Full customer account profile including summary of active & settled loans and recent payments.
- `POST /api/admin/customers` — Register new borrower, auto-generate sequential `CUS-XXX` ID, enforce unique NIC validation.
- `PUT /api/admin/customers/{id}` — Update borrower identity, contact, and address details.
- `POST /api/admin/customers/{id}/photo` & `GET /api/admin/customers/{id}/photo` — Upload (multipart image validation: type & size limit) and serve borrower photographs.
- `GET /api/admin/customers/{id}/eligibility` — Return active loan count vs. max (`2`), explicitly excluding `SETTLED` loans.

**Integration Contract:**
- Expose `CustomerLookupService` (internal Java service interface) so Members 03, 04, 05, and 06 can look up borrower records and eligibility cleanly.

---

### Member 03 — M. H. B. Premerathna (`22CIS0270`)
**Package:** `com.highspeedloan.backend.loan`
**Powers Frontend Screens:** `A06` Loan management, `A07` Create loan, `A08`–`A12` Approvals workflow, `A13` Loan details

**Core Endpoints:**
- `GET /api/admin/loans` — Loan register with search, status (`Current`, `Overdue`, `Settled`), term (`1`–`5`), and start-date sorting, plus portfolio principal/outstanding totals.
- `GET /api/admin/loans/{id}` — Complete loan details including full daily installment schedule and linked payment summary (`A13`).
- `POST /api/admin/loans/preview` — Server-side repayment calculator (principal, 1–5 mo term, 10% flat monthly interest, installment count, daily amount, final-installment rounding).
- `POST /api/admin/loans/requests` — Submit new loan request (`REQ-XXXX`), enforcing the **2-active-loan limit** (excluding settled loans) and 1–5 month term validation.
- `GET /api/admin/approvals` — Pending approval queue (with pending count for sidebar badge).
- `GET /api/admin/approvals/{id}` — Full request review payload with borrower eligibility & schedule preview.
- `POST /api/admin/approvals/{id}/approve` — `OWNER`-only approval transitioning request to `APPROVED_AWAITING_DISBURSEMENT` (does not disburse funds yet).
- `POST /api/admin/approvals/{id}/return` — `OWNER`-only return for correction requiring a non-blank written reason.
- `POST /api/admin/approvals/{id}/disburse` — Confirm disbursement, generate `LN-XXXX` loan, and persist daily `InstallmentSchedule` rows starting the next calendar day.

**Business Rule Checklist:**
- All calculations use `BigDecimal` with rounding remainder applied strictly to the final installment.
- Re-check the 2-active-loan limit inside `@Transactional` on approval and disbursement to prevent race conditions.

---

### Member 04 — S. Keshwin (`22CIS0316`)
**Package:** `com.highspeedloan.backend.payment`
**Powers Frontend Screens:** `A14` Payments, `A15` Receipts & printer, `A16` Printer unavailable state

**Core Endpoints:**
- `GET /api/admin/payments` — Filterable daily/all-dates payment ledger (search by payment ID, receipt ID, loan ID, customer; filter by date & method `Cash` / `Bank transfer`) with summary totals.
- `POST /api/admin/payments` — Record a payment atomically (`@Transactional`):
  - Validate amount > 0 and <= remaining balance (or handle overpayment guard).
  - Support an `Idempotency-Key` header to prevent duplicate submissions on retries.
  - Deduct from loan remaining balance, update paid installments & remaining days, and auto-settle loan when balance reaches `0.00`.
  - Generate exactly one original `Receipt` (`RCP-...`) linked 1-to-1 with `Payment` (`PAY-...`).
- `GET /api/admin/receipts` & `GET /api/admin/receipts/{receiptId}` — Fetch receipt payload containing borrower name, customer ID, loan ref, amount paid, paid date/time, balance after payment, **remaining days**, collector name, and `reprintCount`.
- `POST /api/admin/receipts/{receiptId}/reprint` — Increment `reprintCount`, record reprint timestamp and staff user in audit log, and return updated receipt marked as `REPRINT · COPY N` without creating a new payment.

**Integration Contract:**
- Emit/record payment updates so Member 05's overdue status automatically clears when arrears are paid, and Member 06's Dashboard/Reports immediately reflect new collections.

---

### Member 05 — K. D. S. Perera (`22CIS0320`)
**Package:** `com.highspeedloan.backend.overdue`
**Powers Frontend Screens:** `A17` Overdue accounts, `A18` Debt recovery *(already wired in `frontend/src/services/overdueService.ts`)*

**Core Endpoints (Matching Existing Frontend Contract):**
- `GET /api/admin/overdue` — Return `OverdueOverviewData`: list of overdue accounts (missed days, daily installment, shortfall, remaining balance, escalation stage, Day 4 email & Day 5 SMS timestamps), recent alert logs, and logged recovery contacts.
- `POST /api/admin/overdue/{loanId}/escalate` — Manually or programmatically escalate an overdue loan into the Debt Recovery queue and trigger/log Day 5 Owner & Customer SMS alerts; return `{ account, data }`.
- `GET /api/admin/recovery` — Fetch recovery queue cases (with optional `status` / `officer` filters) and contact histories.
- `POST /api/admin/recovery/{loanId}/contacts` — Log a recovery contact (`channel`, `outcome`, `promisedAmount`, `nextFollowUpDate`, `notes`), auto-updating recovery case status when outcome is `Promise to Pay` or `Escalated to Owner`; return `{ contact, data }`.
- `PATCH /api/admin/recovery/{loanId}/status` — Update recovery status (`Active Recovery`, `Promise to Pay`, `Escalated to Owner`, `Resolved`) and next follow-up date; return `{ data }`.

**Scheduled Jobs & Outbound Alerts:**
- `@Scheduled` daily overdue scanner checking consecutive missed daily installments:
  - **Day 4:** Mark `Day 4 Reminder`, send borrower email via `JavaMailSender` (gracefully log `Queued`/`Failed` if SMTP not configured locally), persist `OverdueAlert`.
  - **Day 5:** Mark `Day 5 Escalated` / `In Recovery`, call Open-Source Android SMS Gateway via `RestClient` for **both Company Owner and Borrower**, create/activate `RecoveryCase`, and persist `OverdueAlert` entries.
- Restrict Debt Recovery Officer role (`DEBT_RECOVERY_OFFICER`) to assigned recovery endpoints only.

---

### Member 06 — S. W. Marapana (`22CIS0323`)
**Package:** `com.highspeedloan.backend.report`
**Powers Frontend Screens:** `A02` Dashboard, `A19` Reports *(already wired in `frontend/src/services/dashboardService.ts` & `reportsService.ts`)*

**Core Endpoints (Matching Existing Frontend Contract):**
- `GET /api/admin/dashboard` — Return `DashboardSummary`:
  - KPI totals: outstanding balance, active loan count, collected today, today's payment count, pending approvals count, overdue installments shortfall, overdue accounts count.
  - Last-7-days daily collections series (`dailyCollections`).
  - Month-to-date `collectionPosition` (scheduled to date, collected to date, collection rate %).
  - Latest recorded `recentPayments`.
- `GET /api/admin/reports` — Accept `type` (`collections` | `disbursed` | `defaults`), `period` (`daily` | `weekly` | `monthly` | `yearly`), and `date` (`YYYY-MM-DD`); return `FinancialReportData` (4 KPIs, chart series, column metadata, breakdown rows, and summary footer).
- `GET /api/admin/reports/export` — Accept `type`, `period`, `date`, and `format` (`pdf` | `xlsx`):
  - `pdf`: Generate formatted Colombo Branch financial report using **OpenPDF** (`application/pdf`).
  - `xlsx`: Generate styled multi-column workbook with totals using **Apache POI** (`application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`).
  - Set `Content-Disposition: attachment; filename="hsl-{type}-{period}-{date}.{ext}"`.

**Performance & Security:**
- Use JPQL / native SQL aggregate queries rather than loading entire tables into memory.
- Restrict all dashboard, report, and export endpoints to `OWNER` (Administrator).

---

## 4. Suggested Implementation Phases

1. **Phase 1 — Foundation (Member 01 leads, Team reviews):**
   - Configure PostgreSQL connection, Flyway, Spring Security + JWT, CORS, `GlobalExceptionHandler`, Swagger UI, and `V1`–`V6` schema migrations.
2. **Phase 2 — Core Domain CRUD & Workflows (All 6 in parallel):**
   - Member 02 (Customers), Member 03 (Loans & Approvals), Member 04 (Payments & Receipts), Member 05 (Overdue & Recovery), Member 06 (Dashboard & Reports).
3. **Phase 3 — Frontend–Backend Integration:**
   - Set `VITE_API_BASE_URL=http://localhost:8080/api` in `frontend/.env.local`.
   - Connect Login (`A01`) JWT storage, then verify end-to-end flows (`Customer → Loan → Approval → Disbursement → Payment → Receipt → Overdue/Recovery → Dashboard & PDF/Excel Reports`).
4. **Phase 4 — Verification & Handoff:**
   - Write controller/service tests (`MockMvc` + JPA tests) for every module, verify RBAC rules per role, and confirm `.\mvnw.cmd test` passes cleanly.

---

## 5. Definition of Done (Backend Module)

A backend module is considered **complete** when:
1. Flyway migration runs cleanly from an empty PostgreSQL database.
2. Every endpoint uses validated DTOs, proper HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`), and enforces role-based permissions.
3. All business rules (2-active-loan limit, `BigDecimal` daily schedule rounding, payment idempotency, Day 4/5 escalation, reprint audit) are enforced server-side.
4. Endpoints are documented in Swagger UI (`/swagger-ui.html`) and verified against the corresponding React frontend screen with `VITE_API_BASE_URL` enabled.
5. `.\mvnw.cmd test` passes with zero failures.
