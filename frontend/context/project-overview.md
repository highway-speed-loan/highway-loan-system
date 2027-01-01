# Highway Speed Loan — Project Overview (Frontend Context)

> **Purpose of this document:** Shared project context for AI coding agents and team members working on the **frontend** repository of the Highway Speed Loan Transaction Management System. Read this file together with [`frontend-team-tasks.md`](./frontend-team-tasks.md) before implementing or modifying any screen.

---

## 1. Project Identity & Scope

| Field | Details |
|---|---|
| **Project Title** | Highway Speed Loan – Transaction Management System |
| **Course / Module** | IS5109 – IS Project for Community |
| **Team** | CIS Group 10, Department of Computing & Information Systems, Faculty of Computing, Sabaragamuwa University of Sri Lanka |
| **Client Organization** | Highway Speed Loan (Colombo Branch, Sri Lanka; Owner: Mr. Suresh Virajitha) |
| **Internal Supervisor** | Mr. A. A. S. Amath (Temporary Lecturer) |
| **Repository Scope** | **Frontend only** (47 staff screens: 21 Admin Desktop + 26 Field-Officer Mobile) |
| **Backend Status** | Developed in a **separate repository (not yet started)**. All frontend screens currently operate on a shared client-side mock-data layer (`src/data/` and `localStorage`). |

### Problem & Solution Summary
Highway Speed Loan currently tracks borrowers, loans, and daily collections in physical ledger books, resulting in manual bookkeeping errors, data redundancy, slow payment history lookups, and delayed overdue follow-ups.

This web-based platform digitizes the daily micro-lending lifecycle across **two staff interfaces** (there is **no borrower-facing mobile app**):
1. **Admin Desktop Workspace (`A01`–`A21`)** — Used by the Company Owner / Administrator and office staff on PCs/laptops for borrower records, loan origination & approvals, payment tracking, office receipt printing, overdue/recovery oversight, reporting, and system/user settings.
2. **Field-Officer Mobile Web Interface (`M01`–`M26`)** — Mobile-optimized responsive web experience used by field officers and debt recovery officers on smartphones for on-the-street daily collections, instant Bluetooth thermal receipt printing, customer lookups, overdue follow-ups, and daily summaries.

---

## 2. Frontend Scope vs. Deferred Backend Scope

### In Scope (This Repository)
- Pixel-accurate layouts matching the Figma UI for all 47 screens (`A01`–`A21`, `M01`–`M26`).
- Reusable UI components, shared Admin shell/sidebar, shared Mobile navigation, forms, tables, modals, badges, and typography.
- Client-side interactions, search/sort/filter behavior, form validation, and navigation flows across all member boundaries.
- Complete UI state coverage: **loading, empty search, validation error, saving/disabled, pending-sync, printer-unavailable, escalation badges, and success states**.
- Shared TypeScript interfaces and centralized mock data so the frontend can later connect cleanly to the backend REST API.

### Out of Scope (Separate Backend Repository — Do Not Implement Here)
- Spring Boot REST APIs, authentication tokens/JWT, and MySQL/PostgreSQL persistence.
- Real SMS Gateway (Open-Source Android SMS Gateway) and email delivery services.
- Automated midnight database backups, server-side cron jobs for overdue detection, and real audit-log storage.
- Server-side PDF/Excel export engines (Apache POI / OpenPDF).
- Real hardware Web Bluetooth thermal printer integration (UI states and mock reconnect/print previews are implemented in the frontend).

---

## 3. Core Domain Rules & Business Logic

AI agents must follow these business rules accurately in UI calculations, labels, validations, and mock data:

1. **Currency & Locale**
   - All monetary values are in **Sri Lankan Rupees (`LKR`)** (e.g., `LKR 48,000` or `LKR 1,200.00` formatted with `en-LK` / tabular numbers).
   - Default branch context: **Colombo Branch, Sri Lanka**.

2. **Borrower Registration**
   - Captures personal details (Full Name, NIC, Street/City/District Address), contact details (Mobile, Email), and a **borrower photograph** (with upload preview).
   - Assigns a unique Customer ID (`CUS-001`, `CUS-002`, etc.).
   - Mandatory fields must be validated before saving or loan approval.

3. **Concurrent Loan Limit**
   - A single borrower may hold a **maximum of 2 active loans simultaneously**, tracked independently.
   - **Settled loans are excluded** from the active-loan count (e.g., `1 / 2 active loans` when a customer has 1 active and 1 settled loan).
   - Eligibility status must be clearly visible during loan creation and approval review.

4. **Loan Terms & Daily Installment Formula**
   - Allowed repayment period: **1 to 5 calendar months** (`t ∈ {1, 2, 3, 4, 5}`).
   - Standard interest model: **10% flat monthly interest** (configurable per loan in the full system; displayed as `10%` monthly flat rate in standard terms).
   - Formula:
     $$\text{Total Repayable} = P + (P \times r \times t)$$
     $$\text{Daily Installment } (A_d) = \frac{P + (P \times r \times t)}{D}$$
     Where:
     - `P` = Principal loan amount (LKR)
     - `r` = Monthly flat interest rate (`0.10`)
     - `t` = Loan period in months (`1` to `5`)
     - `D` = Exact number of scheduled daily installments in the loan term
   - **Schedule convention:** Collections occur **every calendar day (including holidays)** starting the day after disbursement. Any rounding difference is applied to the **final installment**.

5. **Loan Approval Workflow**
   - Loan requests (e.g., `REQ-0021`) enter a **Pending Approvals** queue reviewed only by Administrators.
   - **Approve:** Marks the request as *Approved – awaiting disbursement* (approval does **not** disburse funds or start the schedule until disbursement is confirmed).
   - **Return for Correction:** Requires a written reason visible to the submitting staff member; request remains unapproved.

6. **Daily Payments, Sync & Receipts**
   - Field officers enter payments using quick-amount shortcuts or custom amounts, confirm on a review step, see a saving state (preventing duplicate submissions), and land on a success/receipt view.
   - Poor connectivity is represented via a **Payment Pending Sync (`M17`)** UI state.
   - Every receipt (`RCP-...`) must show: **borrower name, loan reference, amount paid, paid date/time, updated remaining balance, remaining days**, and whether it is an **Original** or a numbered **Reprint Copy**.
   - Office and mobile printer UI must support Connected, Reconnecting, and **Office Printer Unavailable (`A16`)** states.

7. **Overdue Escalation & Debt Recovery**
   - **Day 4 of non-payment:** Reminder email status indicator for the customer.
   - **Day 5 of consecutive missed payments:** Overdue escalation threshold (SMS alert to both **Company Owner** and **Customer** in the backend) and **Debt Recovery** handoff.
   - Overdue and recovery screens track missed days, shortfall amounts, contact history, and recovery officer actions.

8. **User Roles (RBAC)**
   - **Owner / Administrator:** Full desktop access — Dashboard, Customers, Loans & Approvals, Payments & Receipts, Overdue & Recovery, Financial Reports (Daily/Weekly/Monthly/Yearly for Disbursals, Collections, Defaults), User Management, and Settings/Activity Logs.
   - **Staff / Field Officer:** Mobile-first access — Login, Home Dashboard, Customer Directory & Registration, Loan Viewing/Requests, Daily Payment Collection, Receipt Printing, Daily Collections & Summary, Profile & Settings.
   - **Debt Recovery Officer:** Restricted to assigned overdue accounts, debt recovery collection, contact history, and logged recovery actions.

---

## 4. Technical Stack & Actual Repository Setup

> **Important Note for AI Agents:** Although the original academic proposal mentioned Tailwind CSS, the actual initialized frontend repository uses **React + TypeScript + Vite + React Router + Vanilla CSS** (Tailwind is **not** installed). Do **not** write Tailwind utility classes unless the team explicitly decides to install Tailwind. Follow the existing CSS architecture and design tokens.

### Installed Packages (`package.json`)
- **Framework:** React `^19.2.8`, React DOM `^19.2.8`
- **Language:** TypeScript `~6.0.2`
- **Build Tool:** Vite `^8.2.2` (`@vitejs/plugin-react` `^6.1.0`)
- **Routing:** React Router `^8.5.1` (`react-router`, using `BrowserRouter` in `src/main.tsx`)
- **Icons:** Lucide React `^1.73.0` (`lucide-react`)
- **Linting:** ESLint `^10.9.0` + `typescript-eslint`

### Scripts
- `npm run dev` — Start local Vite dev server
- `npm run build` — Run TypeScript project build (`tsc -b`) and Vite production bundle
- `npm run lint` — Run ESLint across the codebase
- `npm run preview` — Preview production build locally

### Current Directory Structure
```text
frontend/
├── context/                       # AI agent & team context documentation
│   ├── project-overview.md        # This file
│   └── frontend-team-tasks.md     # Member ownership & 47-screen breakdown
├── public/                        # Static assets
├── src/
│   ├── assets/                    # Brand logo (highway-speed-loan-logo.jpeg), images
│   ├── components/                # Shared & reusable UI components (e.g. Login/)
│   ├── data/                      # Shared mock data & TypeScript interfaces
│   │   ├── customersData.ts       # Seeded customers (CUS-001..CUS-005)
│   │   └── paymentsData.ts        # Seeded payments & receipts (PAY-..., RCP-...)
│   ├── pages/                     # Route-level page components + paired CSS files
│   ├── App.tsx                    # Route registry, Admin Shell, and Loan/Approval views
│   ├── index.css                  # Global design tokens, typography & Admin shell styles
│   └── main.tsx                   # React root + BrowserRouter mount
├── package.json
└── vite.config.ts
```

### Planned Full-System Architecture (For Future Backend Alignment)
When the backend repository is built later, it will use **Spring Boot** + **PostgreSQL/MySQL** + **Open-Source Android SMS Gateway** + **Apache POI / OpenPDF**. Keep frontend data access clean and typed so mock stores in `src/data/` can be replaced with REST API calls without rewriting page UIs.

---

## 5. Brand Identity & Shared UI Rules

All 47 screens must preserve the Highway Speed Loan visual identity defined in Figma and `src/index.css`:

- **Brand Palette:**
  - **Primary Red:** `#c92527` (`--red`), active nav `#cb2628`, hover `#b71f22`
  - **Charcoal:** `#1d1d23` (sidebar/dark surfaces), hover `#2a2a31`, primary text `#232329`
  - **White & Neutral Surfaces:** `#ffffff` (cards/topbar), `#f7f7f8` (page canvas), `#e2e2e7` (`--border`), `#70717b` (`--muted`)
  - **Semantic Accents:** Positive/Current Green `#11843e` (`--green`, soft bg `#edf7f0`), Overdue/Alert Red `#b42318` (soft bg `#fff0ef`), Settled Neutral `#73737c` (soft bg `#f2f2f4`)
- **Typography:** `Inter`, `"Segoe UI", Arial, sans-serif`; use `font-variant-numeric: tabular-nums` for currency columns and amounts.
- **Consistency Rules:**
  - Keep **Dashboard (`A02`)** visually consistent with all other Admin screens (same sidebar, topbar, colors, spacing, and typography).
  - Use **Lucide React** icons consistently instead of raw Unicode symbols where refactoring shared components.
  - Retain Figma screen codes (`A01`–`A21`, `M01`–`M26`) in route documentation and review references.
  - Ensure mobile views (`M01`–`M26`) are optimized for fast, thumb-friendly, on-the-go field entry (target < 3s load on 4G networks).

---

## 6. Shared Mock Data & Domain Entities

To ensure seamless navigation across member boundaries (`Customer → Loan → Payment → Receipt` and `Overdue → Recovery → Contact History`), **all members must share the same canonical IDs, names, dates, and LKR amounts**.

### Canonical Demo Entities (Current Baseline)
- **Demo Reference Date:** `21 Oct 2026`
- **Staff / Users:** `Dinesh Perera` (Administrator), `Ayesha de Silva` (Field Collector)
- **Customers (`src/data/customersData.ts`):**
  - `CUS-001` — Nimal Perera (`LN-1048` Active LKR 48,000; `LN-1043` Settled LKR 0)
  - `CUS-002` — Kumari Jayasinghe (`LN-1047` Overdue LKR 24,750)
  - `CUS-003` — Mohamed Rizwan (`LN-1046` Overdue LKR 94,900)
  - `CUS-004` — Sanduni Silva (`LN-1045` Active LKR 11,000)
  - `CUS-005` — Sunil Fernando (`LN-1044` Active LKR 39,000)
- **Pending Loan Requests (`src/App.tsx`):** `REQ-0021` (Nimal Perera / `CUS-001`), `REQ-0022` (note: currently uses `CUS-004` for Dilini Fernando in `App.tsx`—should be reconciled to a non-conflicting ID such as `CUS-006` when consolidating shared mock data).
- **Payments & Receipts (`src/data/paymentsData.ts`):**
  - `PAY-1021-01` / `RCP-1021-01` (`LN-1048`, Nimal Perera, LKR 1,200.00)
  - `PAY-1021-02` / `RCP-1021-02` (`LN-1045`, Sanduni Silva, LKR 1,100.00)
  - `PAY-1021-03` / `RCP-1021-03` (`LN-1044`, Sunil Fernando, LKR 1,000.00)

### Core Data Models (Aligned with Proposal ER & Class Diagrams)
- `User`: `userId`, `fullName`, `username`, `role` (`Owner` | `Staff` | `DebtRecoveryOfficer`), `phone`, `isActive`
- `Customer` / `Borrower`: `id`, `name`, `nic`, `mobile`, `email`, `street`, `city`, `district`, `photoUrl`, `registeredDate`, `activeLoans`, `maxLoans`
- `Loan`: `id`, `customerId`, `principal`, `interestRate`, `interestAmount`, `totalAmount`, `periodMonths`, `totalDays`, `dailyInstallment`, `balance`, `daysRemaining`, `startDate`, `endDate`, `status` (`Current` | `Overdue` | `Settled`)
- `LoanRequest`: `id`, `customerId`, `customer`, `principal`, `term`, `activeLoans`, `submitted`, `state` (`pending` | `approved` | `returned`), `reason?`
- `Payment`: `paymentId`, `receiptId`, `loanId`, `customerId`, `amountPaid`, `paymentDate`, `method`, `collectedBy`, `balanceAfter`, `daysRemainingAfter`, `syncStatus?`
- `Receipt`: `receiptId`, `paymentId`, `receiptNo`, `printedBy`, `printedDate`, `balanceShown`, `daysRemainingShown`, `reprintCount`
- `Alert` / `Notification`: `alertId`, `loanId`, `customerId`, `type` (`Day4Reminder` | `Day5Escalation` | `System`), `recipientType`, `recipientPhone`, `message`, `sentDate`, `status`
- `RecoveryContact`: `contactId`, `loanId`, `customerId`, `officerName`, `contactDate`, `channel`, `outcome`, `notes`, `missedDays`, `shortfallAmount`
- `ReportSummary`: `reportId`, `reportType` (`Disbursed` | `Collections` | `Defaults`), `periodType` (`Daily` | `Weekly` | `Monthly` | `Yearly`), `generatedDate`, `totals`

---

## 7. Guidelines for AI Agents Working on This Repo

1. **Check screen ownership first:** Before editing or creating screens, check [`frontend-team-tasks.md`](./frontend-team-tasks.md) so you stay within the requested team member's assigned screens unless asked to work on shared shell/data utilities.
2. **Never break shared navigation or existing routes:** Keep `src/App.tsx` routes clean and move growing feature screens into dedicated files under `src/pages/admin/` and `src/pages/mobile/` (or `src/pages/`) rather than bloating `src/App.tsx`.
3. **Reuse shared mock data:** Import from `src/data/` rather than hardcoding conflicting customer IDs, loan references, or balances per page.
4. **Match Figma screen codes & states:** Every assigned screen variant (loading, empty, validation error, pending sync, printer unavailable, post-action state) must be reachable and testable via UI controls or routes.
5. **Verify before finishing:** Run `npm run build` and `npm run lint` to ensure zero TypeScript or ESLint errors.
