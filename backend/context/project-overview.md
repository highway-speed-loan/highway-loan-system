# Highway Speed Loan — Project Overview (Backend Context)

> **Purpose of this document:** Shared project context for AI coding agents and team members working on the **backend** service (`backend/`) of the Highway Speed Loan Transaction Management System. Read this file together with [`backend-team-tasks.md`](./backend-team-tasks.md) before implementing or modifying any module.

---

## 1. Project Identity & Scope

| Field | Details |
|---|---|
| **Project Title** | Highway Speed Loan – Transaction Management System |
| **Course / Module** | IS5109 – IS Project for Community |
| **Team** | CIS Group 10, Department of Computing & Information Systems, Faculty of Computing, Sabaragamuwa University of Sri Lanka |
| **Client Organization** | Highway Speed Loan (Colombo Branch, Sri Lanka; Owner: Mr. Suresh Virajitha) |
| **Internal Supervisor** | Mr. A. A. S. Amath (Temporary Lecturer) |
| **Module Scope** | **Spring Boot REST Backend** (`backend/`, package `com.highspeedloan.backend`) |
| **Current Priority** | **Admin Desktop APIs (`A01`–`A21`) first.** Field-Officer Mobile (`M01`–`M26`) endpoints will reuse/extend the same core domain services in a later phase. |

### Problem & Solution Summary
Highway Speed Loan currently tracks borrowers, loans, and daily collections in physical ledger books, resulting in manual bookkeeping errors, data redundancy, slow payment history lookups, and delayed overdue follow-ups.

This Spring Boot backend provides the secure, transactional REST API, PostgreSQL persistence, scheduled overdue detection, email/SMS alerting, and PDF/Excel financial reporting that powers the React frontend (`../frontend`).

---

## 2. Backend Scope & Responsibilities

### In Scope (`backend/`)
- RESTful JSON APIs under `/api/**` consumed by the React frontend (`VITE_API_BASE_URL=http://localhost:8080/api`).
- Stateless **JWT authentication** (`Authorization: Bearer <token>`) and **Role-Based Access Control (RBAC)** for `OWNER` (Administrator), `STAFF` (Field Collector), and `DEBT_RECOVERY_OFFICER`.
- PostgreSQL persistence with **Spring Data JPA** and versioned schema migrations using **Flyway**.
- Authoritative server-side enforcement of all lending, repayment, rounding, receipt, and escalation business rules.
- Scheduled background jobs (`@EnableScheduling`) for daily **Day 4 / Day 5 overdue detection** and scheduled database backup triggers.
- Outbound notifications via **JavaMailSender** (Day 4 reminder emails) and HTTP integration with an **Open-Source Android SMS Gateway** (Day 5 Owner & Customer SMS alerts).
- Server-side financial report exports using **OpenPDF** (`.pdf`) and **Apache POI** (`.xlsx`).
- Interactive API documentation via **SpringDoc OpenAPI / Swagger UI** (`/swagger-ui.html`).

### Out of Scope
- React UI / CSS (handled in `../frontend`).
- Direct browser/device Web Bluetooth thermal printer hardware control (the backend supplies receipt data, original/reprint counters, and audit timestamps; printing runs on the client).

---

## 3. Core Domain Rules & Business Logic

All services and controllers must enforce these rules authoritatively on the server (never rely solely on frontend validation):

1. **Currency & Precision**
   - All monetary values are in **Sri Lankan Rupees (`LKR`)**.
   - Always use `BigDecimal` (`NUMERIC(12, 2)` in PostgreSQL) for monetary calculations — never `double` or `float`.
   - Default branch context: **Colombo Branch, Sri Lanka**.

2. **Borrower Registration**
   - Captures Full Name, unique NIC, Mobile, Email, Street/City/District address, and Borrower Photograph (uploaded file stored on disk/object storage with URL served by API).
   - Assigns sequential human-readable Customer ID (`CUS-001`, `CUS-002`, …).

3. **Concurrent Loan Limit**
   - A single borrower may hold a **maximum of 2 active loans simultaneously**, tracked independently.
   - **Active loans** include `CURRENT` and `OVERDUE` loans; **Settled loans are excluded** from the active-loan count.
   - Enforce this rule both when submitting a `LoanRequest` and again atomically when approving/disbursing.

4. **Loan Terms & Daily Installment Formula**
   - Allowed repayment period: **1 to 5 calendar months** ($t \in \{1, 2, 3, 4, 5\}$).
   - Standard interest model: **10% flat monthly interest** (`0.10`, stored per loan so future rate configuration does not alter existing loans).
   - Formula:
     $$\text{Total Interest} = P \times r \times t$$
     $$\text{Total Repayable} = P + (P \times r \times t)$$
     $$\text{Daily Installment } (A_d) = \frac{\text{Total Repayable}}{D}$$
     Where:
     - $P$ = Principal amount (LKR)
     - $r$ = Monthly flat interest rate (`0.10`)
     - $t$ = Term in calendar months (`1`–`5`)
     - $D$ = Exact number of scheduled daily installments in the calendar-month term
   - **Schedule convention:** Collections occur **every calendar day (including holidays)** starting the day after the actual disbursement date. Any rounding remainder is applied to the **final installment** so $\sum \text{installments} = \text{Total Repayable}$ exactly.

5. **Loan Approval Workflow**
   - Staff submit loan requests (`REQ-0021`, …) into a **Pending Approvals** queue reviewed only by `OWNER` / Administrator.
   - **Approve:** Transitions request to `APPROVED_AWAITING_DISBURSEMENT`. Approval records reviewer & timestamp but **does not disburse funds or start the schedule** until disbursement is confirmed.
   - **Return for Correction:** Requires a non-blank written reason stored in audit history; request remains unapproved (`RETURNED`).
   - **Disburse:** Generates the live `Loan` (`LN-...`) and daily installment schedule from the actual disbursement date.

6. **Daily Payments, Idempotency & Receipts**
   - Recording a payment atomically updates the loan's remaining balance, remaining days, and installment statuses (marking the loan `SETTLED` when balance reaches `0.00`).
   - Support an idempotency key / duplicate-submission guard so retries never double-charge a borrower.
   - Every payment generates exactly **one original receipt** (`RCP-...`) containing: borrower name, customer ID, loan reference, amount paid, payment date/time, updated remaining balance, remaining days, and collector name.
   - **Reprinting** increments `reprintCount` and records audit timestamps without creating a new payment or changing the loan balance.

7. **Overdue Escalation & Debt Recovery**
   - Daily scheduled job evaluates consecutive missed calendar installments:
     - **Day 4 of consecutive non-payment:** Marks loan `OVERDUE` / `DAY_4_REMINDER` and sends a reminder email to the borrower (logged in `overdue_alerts`).
     - **Day 5 of consecutive non-payment:** Escalates to `DAY_5_ESCALATED` / `IN_RECOVERY`, sends SMS alerts to **both the Company Owner and the Customer** via the Android SMS Gateway, and hands off the account to the **Debt Recovery** queue.
   - Recovery officers log contact attempts (channel, outcome, promised amount, next follow-up date, notes) and update recovery case status (`Active Recovery`, `Promise to Pay`, `Escalated to Owner`, `Resolved`).

8. **User Roles (RBAC)**
   - `OWNER` (Administrator): Full access to all `/api/admin/**` endpoints (Dashboard, Customers, Loans, Approvals, Payments, Receipts, Overdue, Recovery, Reports, Exports, Users, Settings, Activity Logs).
   - `STAFF` (Field Officer): Customer lookup/registration, loan viewing/requests, payment recording, receipt generation, daily collections/summary.
   - `DEBT_RECOVERY_OFFICER`: Restricted to assigned overdue/recovery cases, contact history logging, and recovery payment recording.

---

## 4. Technical Stack & Actual Repository Setup

### Installed Stack (`backend/pom.xml`)
- **Framework:** Spring Boot `4.2.1` (`spring-boot-starter-parent`)
- **Language:** Java `25`
- **Build Tool:** Apache Maven (`./mvnw`)
- **Database:** PostgreSQL (`org.postgresql:postgresql`) + Flyway (`spring-boot-starter-flyway`, `flyway-database-postgresql`)
- **Web & Validation:** `spring-boot-starter-webmvc`, `spring-boot-starter-validation`
- **Persistence:** `spring-boot-starter-data-jpa`
- **Security & JWT:** `spring-boot-starter-security`, `io.jsonwebtoken:jjwt-api/impl/jackson` (`0.13.0`)
- **Email:** `spring-boot-starter-mail`
- **Reporting & Exports:** Apache POI (`poi` + `poi-ooxml` `6.0.1`) for `.xlsx`, OpenPDF (`openpdf` `4.0.1`) for `.pdf`
- **API Docs:** SpringDoc OpenAPI (`springdoc-openapi-starter-webmvc-ui` `3.1.1`)
- **Monitoring & Dev:** `spring-boot-starter-actuator`, `spring-boot-devtools`, `lombok`

### Build & Run Commands
- `.\mvnw.cmd spring-boot:run` — Start local backend server (default port `8080`)
- `.\mvnw.cmd test-compile` — Verify compilation of main and test sources
- `.\mvnw.cmd test` — Run unit and integration test suite
- `.\mvnw.cmd clean package` — Build executable JAR

### Recommended Modular Package Structure
Organize code by **domain feature** (vertical slices matching the 6 team members) to minimize merge conflicts:

```text
backend/
├── context/
│   ├── project-overview.md          # This file
│   └── backend-team-tasks.md        # 6-member backend task allocation
├── pom.xml
└── src/
    ├── main/
    │   ├── java/com/highspeedloan/backend/
    │   │   ├── BackendApplication.java
    │   │   ├── common/              # Shared config (CORS, Security, OpenAPI), GlobalExceptionHandler, ApiError, Money/Date utils
    │   │   ├── auth/                # Member 01: Auth, JWT, Users, Settings, Activity Logs
    │   │   ├── customer/            # Member 02: Customers, Photos, Eligibility
    │   │   ├── loan/                # Member 03: Loan Requests, Approvals, Loans, Daily Schedules
    │   │   ├── payment/             # Member 04: Payments, Allocation, Receipts, Reprints
    │   │   ├── overdue/             # Member 05: Overdue Detection Job, Alerts (Email/SMS), Debt Recovery & Contacts
    │   │   └── report/              # Member 06: Admin Dashboard Aggregation, Financial Reports, PDF/Excel Export
    │   └── resources/
    │       ├── application.properties
    │       └── db/migration/        # Flyway SQL scripts (V1__..., V2__..., ...)
    └── test/
        └── java/com/highspeedloan/backend/
```

---

## 5. Frontend Integration Contract

The React frontend (`../frontend`) already has a typed API client (`src/services/apiClient.ts`) configured via `VITE_API_BASE_URL=http://localhost:8080/api`.

### Existing Frontend Endpoint Expectations
- **Headers:** `Authorization: Bearer <jwt>`, `Accept: application/json` (or binary stream for exports).
- **CORS:** Allow `http://localhost:5173` (Vite dev server) with `GET, POST, PUT, PATCH, DELETE, OPTIONS` and expose `Content-Disposition` header for file downloads.
- **Already wired frontend services:**
  - `GET /api/admin/dashboard` → `DashboardSummary`
  - `GET /api/admin/reports?type={collections|disbursed|defaults}&period={daily|weekly|monthly|yearly}&date=YYYY-MM-DD` → `FinancialReportData`
  - `GET /api/admin/reports/export?type=...&period=...&date=...&format={pdf|xlsx}` → downloadable `.pdf` or `.xlsx` stream with `Content-Disposition: attachment; filename="..."`
  - `GET /api/admin/overdue` → `OverdueOverviewData`
  - `POST /api/admin/overdue/{loanId}/escalate` → `{ account, data }`
  - `POST /api/admin/recovery/{loanId}/contacts` → `{ contact, data }`
  - `PATCH /api/admin/recovery/{loanId}/status` → `{ data }`

### Canonical Seed Data (For Local Dev / Demo Alignment)
When creating the Flyway dev seed migration, use the same canonical IDs as the frontend (`CUS-001`–`CUS-005`, `LN-1043`–`LN-1048`, `REQ-0021`, `PAY-1021-01`–`03`, `RCP-1021-01`–`03`, reference date `2026-10-21`) so frontend and backend testing align seamlessly.

---

## 6. Guidelines for AI Agents & Team Members

1. **Stay within module ownership:** Check [`backend-team-tasks.md`](./backend-team-tasks.md) before editing files outside your package; coordinate changes in `common/` and `db/migration/`.
2. **Never break Flyway ordering:** Always check existing `V*__*.sql` files before adding a new migration version; never modify an already-applied migration script.
3. **Never expose JPA entities directly in controllers:** Use dedicated Request/Response DTOs with Bean Validation annotations.
4. **Enforce RBAC and transactions:** Annotate state-changing service methods with `@Transactional` and protect controllers with `@PreAuthorize`.
5. **Verify before pushing:** Run `.\mvnw.cmd test-compile` and `.\mvnw.cmd test` to ensure clean compilation and passing tests.
