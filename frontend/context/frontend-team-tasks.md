# Highway Speed Loan — Frontend Team Task Allocation

> **Source:** CIS Group 10 Frontend Team Allocation (7 November 2026) — Named screen ownership for the existing Figma UI.
> **Scope:** **Frontend only** (47 existing screens: `A01`–`A21` Admin Desktop + `M01`–`M26` Field-Officer Mobile). Backend services, databases, SMS/email delivery, and real printer hardware integration are **outside** this allocation.

---

## 1. Team Summary

| # | Index No | Member | Frontend Area | Screens | Admin (`A`) | Mobile (`M`) |
|---|---|---|---|---:|---|---|
| 01 | `22CIS0253` | **D. P. M. M. Dasanayaka** | Authentication and application settings *(+ shared layout/UI coordination)* | **5** | `A01`, `A20`, `A21` | `M01`, `M26` |
| 02 | `22CIS0264` | **S. S. Bandarigidage** | Customer directory and customer account | **9** | `A03`, `A04`, `A05` | `M03`–`M08` |
| 03 | `22CIS0270` | **M. H. B. Premerathna** | Loan creation, approval and loan details | **10** | `A06`–`A13` | `M10`, `M11` |
| 04 | `22CIS0316` | **S. Keshwin** | Payment entry, receipts and printer states | **9** | `A14`, `A15`, `A16` | `M12`–`M17` |
| 05 | `22CIS0320` | **K. D. S. Perera** | Overdue accounts, recovery and notifications | **7** | `A17`, `A18` | `M21`–`M25` |
| 06 | `22CIS0323` | **S. W. Marapana** | Dashboards, reports and collection summaries | **7** | `A02`, `A19` | `M02`, `M09`, `M18`–`M20` |
| | | **Total** | **All existing staff interfaces** | **47** | **21 screens** | **26 screens** |

*Note: Every screen has one primary owner. Screen counts include loading, empty, error, and success state screens defined in Figma. Members with fewer screens coordinate shared components or interaction-heavy flows.*

---

## 2. Detailed Member Assignments

> **Status Key (snapshot of current repo):**
> - `Started` — Initial component/route exists in `src/`; review against Figma, responsive behavior, shared mock data, and all required UI states before marking complete.
> - `Pending` — Not yet implemented in `src/`.

---

### Member 01 — D. P. M. M. Dasanayaka (`22CIS0253`)
**Area:** Authentication and application settings | **5 screens**

| Code | Interface | Existing Figma Screen Title | Suggested Route | Repo Status |
|---|---|---|---|---|
| `A01` | Admin Desktop | Login | `/login` | Started (`src/components/Login/Login.tsx`) |
| `A20` | Admin Desktop | User management | `/admin/users` | Pending |
| `A21` | Admin Desktop | Settings and activity logs | `/admin/settings` | Pending |
| `M01` | Field Mobile | Login | `/mobile/login` | Pending |
| `M26` | Field Mobile | Profile and settings | `/mobile/settings` | Pending |

**Implementation Requirements:**
- Build desktop (`A01`) and mobile (`M01`) login forms, user-management tables (`A20`), settings controls, and activity-log views (`A21`, `M26`).
- Provide **required-field validation, invalid-login error, loading, and disabled** UI states (with mock authentication transitions to `/admin/dashboard` and `/mobile/home` for demo/review).
- **Cross-Team Shared Responsibility:** Coordinate the shared **Admin sidebar & topbar shell**, **Mobile bottom/top navigation shell**, reusable **buttons, form controls, status badges, and typography** across all 6 members.

---

### Member 02 — S. S. Bandarigidage (`22CIS0264`)
**Area:** Customer directory and customer account | **9 screens**

| Code | Interface | Existing Figma Screen Title | Suggested Route | Repo Status |
|---|---|---|---|---|
| `A03` | Admin Desktop | Customer management | `/admin/customers` | Started (`src/pages/Customers.tsx`) |
| `A04` | Admin Desktop | Customer account CUS-001 | `/admin/customers/:id` | Started (`src/pages/CustomerAccount.tsx`) |
| `A05` | Admin Desktop | Add or edit customer | `/admin/customers/new`, `/admin/customers/:id/edit` | Started (`src/pages/EditCustomer.tsx`) |
| `M03` | Field Mobile | Loading customer list | `/mobile/customers` *(loading state)* | Pending |
| `M04` | Field Mobile | Customer list | `/mobile/customers` | Pending |
| `M05` | Field Mobile | No customer search results | `/mobile/customers` *(empty search state)* | Pending |
| `M06` | Field Mobile | Add or edit customer | `/mobile/customers/new`, `/mobile/customers/:id/edit` | Pending |
| `M07` | Field Mobile | Customer validation errors | `/mobile/customers/new` *(validation state)* | Pending |
| `M08` | Field Mobile | Customer details | `/mobile/customers/:id` | Pending |

**Implementation Requirements:**
- Build searchable and sortable customer lists (`A03`, `M04`), customer account/detail views (`A04`, `M08`), and add/edit forms (`A05`, `M06`).
- Implement **photo-upload preview**, **Customer ID sorting** (and search by customer name or ID), **empty search results (`M05`)**, **loading skeleton/placeholders (`M03`)**, and **mandatory field validation errors (`M07`)**.
- Connect every customer profile and loan card cleanly to Member 03's loan screens (`/admin/loans/:id`, `/mobile/loans/:id`) and Member 06's payment history (`M09`).

---

### Member 03 — M. H. B. Premerathna (`22CIS0270`)
**Area:** Loan creation, approval and loan details | **10 screens**

| Code | Interface | Existing Figma Screen Title | Suggested Route | Repo Status |
|---|---|---|---|---|
| `A06` | Admin Desktop | Loan management | `/admin/loans` | Started (`src/App.tsx`) |
| `A07` | Admin Desktop | Create loan | `/admin/loans/new` | Started (`src/App.tsx`) |
| `A08` | Admin Desktop | Pending loan approvals | `/admin/approvals` | Started (`src/App.tsx`) |
| `A09` | Admin Desktop | Review REQ-0021 | `/admin/approvals/:id` | Started (`src/App.tsx`) |
| `A10` | Admin Desktop | Loan approved - awaiting disbursement | `/admin/approvals/:id/approved` | Started (`src/App.tsx`) |
| `A11` | Admin Desktop | Return request for correction | `/admin/approvals/:id/return` | Started (`src/App.tsx`) |
| `A12` | Admin Desktop | Pending queue after a decision | `/admin/approvals` *(post-decision state)* | Started (`src/App.tsx`) |
| `A13` | Admin Desktop | Loan details | `/admin/loans/:id` | Pending |
| `M10` | Field Mobile | Loan list | `/mobile/loans` | Pending |
| `M11` | Field Mobile | Loan details | `/mobile/loans/:id` | Pending |

**Implementation Requirements:**
- Build the loan register (`A06`, `M10`), creation form with live repayment schedule preview (`A07`), approval queue (`A08`, `A12`), review & decision screens (`A09`, `A10`, `A11`), and full loan details (`A13`, `M11`).
- Implement the visible **two-active-loan limit** (excluding settled loans), 1–5 month term selector, 10% flat monthly interest calculation, daily installment preview, and loan status presentation using **shared mock data** (reconciling `App.tsx` seed data with `src/data/`).
- Connect approval, correction, post-decision queue navigation, and wire the `View →` buttons in `A06` and customer loan links to `A13` / `M11`, plus link into Member 04's payment screens.

---

### Member 04 — S. Keshwin (`22CIS0316`)
**Area:** Payment entry, receipts and printer states | **9 screens**

| Code | Interface | Existing Figma Screen Title | Suggested Route | Repo Status |
|---|---|---|---|---|
| `A14` | Admin Desktop | Payments | `/admin/payments` | Started (`src/pages/Payments.tsx`) |
| `A15` | Admin Desktop | Receipts and printer | `/admin/payments/receipts` | Started (`src/pages/ReceiptsPrinter.tsx`) |
| `A16` | Admin Desktop | Office printer unavailable | `/admin/payments/receipts` *(printer unavailable state)* | Pending |
| `M12` | Field Mobile | Record payment | `/mobile/payments/new` | Pending |
| `M13` | Field Mobile | Review payment | `/mobile/payments/review` | Pending |
| `M14` | Field Mobile | Saving payment | `/mobile/payments/saving` *(or inline state)* | Pending |
| `M15` | Field Mobile | Payment success | `/mobile/payments/success` | Pending |
| `M16` | Field Mobile | Receipt | `/mobile/receipts/:id` | Pending |
| `M17` | Field Mobile | Payment pending sync | `/mobile/payments/pending-sync` | Pending |

**Implementation Requirements:**
- Build mobile payment entry (`M12`) with **amount shortcuts** and **custom amount input**, review (`M13`), saving (`M14`), and success (`M15`) states.
- Display **payment allocation** and **updated remaining balance** consistently across review, success, and receipt screens.
- **Prevent repeat/duplicate submissions** while in the saving state (`M14`).
- Build receipt preview (`A15`, `M16`) showing borrower name, loan ref, amount paid, paid date, remaining balance, remaining days, and original/reprint markers.
- Build **payment pending-sync (`M17`)** and **office printer unavailable (`A16`)** UI states; provide `View receipt` and `Next collection` navigation (connecting to Member 06's `M18` post-collection home state).

---

### Member 05 — K. D. S. Perera (`22CIS0320`)
**Area:** Overdue accounts, recovery and notifications | **7 screens**

| Code | Interface | Existing Figma Screen Title | Suggested Route | Repo Status |
|---|---|---|---|---|
| `A17` | Admin Desktop | Overdue accounts | `/admin/overdue` | Pending |
| `A18` | Admin Desktop | Debt recovery | `/admin/recovery` | Pending |
| `M21` | Field Mobile | Overdue customers | `/mobile/overdue` | Pending |
| `M22` | Field Mobile | Day 5 overdue installment | `/mobile/overdue/:id` | Pending |
| `M23` | Field Mobile | Debt recovery | `/mobile/recovery` | Pending |
| `M24` | Field Mobile | Contact history | `/mobile/recovery/:id/contacts` | Pending |
| `M25` | Field Mobile | Notifications | `/mobile/notifications` | Pending |

**Implementation Requirements:**
- Build overdue lists and filters (`A17`, `M21`), missed-day and shortfall labels, Day 5 overdue installment details (`M22`), debt recovery views (`A18`, `M23`), contact history (`M24`), and notification views (`M25`).
- Display **Day 4 reminder** and **Day 5 escalation** information clearly as UI states/badges.
- Build readable status labels and contact actions (call/log contact/follow-up modals with mock state).
- *Out of scope:* Actual SMS/email delivery and backend overdue calculation services.
- Connect the `Overdue` and `Recovery` sidebar links in `Shell` (currently placeholders pointing to `/admin/loans`) to `/admin/overdue` and `/admin/recovery`.

---

### Member 06 — S. W. Marapana (`22CIS0323`)
**Area:** Dashboards, reports and collection summaries | **7 screens**

| Code | Interface | Existing Figma Screen Title | Suggested Route | Repo Status |
|---|---|---|---|---|
| `A02` | Admin Desktop | Dashboard | `/admin/dashboard` | Started (`src/pages/Dashboard.tsx`) |
| `A19` | Admin Desktop | Reports | `/admin/reports` | Pending |
| `M02` | Field Mobile | Home dashboard | `/mobile/home` | Pending |
| `M09` | Field Mobile | Loan payment history | `/mobile/loans/:id/history` | Pending |
| `M18` | Field Mobile | Home after collection | `/mobile/home?collected=true` *(post-collection state)* | Pending |
| `M19` | Field Mobile | Daily collections | `/mobile/collections` | Pending |
| `M20` | Field Mobile | Daily summary | `/mobile/summary` | Pending |

**Implementation Requirements:**
- Build the Admin Dashboard (`A02`), Reports (`A19` — daily/weekly/monthly/yearly filters for disbursed loans, collections, and defaults), Mobile Home (`M02`), Post-Collection Home state (`M18`), Loan Payment History (`M09`), Daily Collections (`M19`), and Daily Summary (`M20`).
- Implement charts, date/period filters, summary totals, and mock export controls using shared mock data.
- Keep Dashboard (`A02`) consistent with the shared Admin sidebar, topbar, brand colors, spacing, and typography.
- Connect the `Reports` sidebar link in `Shell` to `/admin/reports`, and connect `M18` with Member 04's payment completion flow (`M15` → `M18`).

---

## 3. Cross-Member Navigation & Integration Flows

All team members must wire their screens together across ownership boundaries so end-to-end journeys work seamlessly in the combined frontend:

1. **Auth & Navigation Flow:**
   - `A01` (Member 01) → `A02` Dashboard (Member 06) → All Admin sidebar sections (`A03`, `A06`, `A08`, `A14`, `A17`, `A18`, `A19`, `A20`, `A21`).
   - `M01` (Member 01) → `M02` Mobile Home (Member 06) → Mobile navigation (`M04`, `M10`, `M12`, `M19`, `M21`, `M25`, `M26`).
2. **Core Lending & Collection Journey:**
   - `Customer (A03/A04, M04/M08)` [Member 02] → `Loan (A06/A07/A13, M10/M11)` [Member 03] → `Payment (A14, M12–M15)` [Member 04] → `Receipt (A15/A16, M16)` [Member 04] → `Post-Collection Home / Summary (M18–M20)` & `Payment History (M09)` [Member 06].
3. **Overdue & Recovery Journey:**
   - `Overdue (A17, M21/M22)` [Member 05] → `Debt Recovery (A18, M23)` [Member 05] → `Contact History (M24)` [Member 05] & `Record Payment (M12)` [Member 04].

---

## 4. Definition of Done & Handoff Rules

A screen is considered **complete** when:
1. Its layout, spacing, colors, and typography match the Figma design and shared Highway Speed Loan identity (red, charcoal, white).
2. All displayed controls (tabs, filters, search, sorting, forms, buttons, modals, export/print triggers) work interactively with the **shared mock-data source**.
3. All required UI states (loading, empty, validation error, disabled/saving, pending-sync, printer unavailable, escalation, success) are implemented and demonstrably reachable.
4. All internal and cross-member navigation links work in the combined frontend without dead routes.
5. Responsive layout issues are resolved (desktop/tablet for `A` screens; mobile viewport for `M` screens).
6. The build (`npm run build`) and linter (`npm run lint`) pass with zero errors.
7. Each member reviews **at least one other member's screens** before final handoff.

---

## 5. Complete Screen Index (Quick Lookup for AI Agents)

### Admin Desktop (`A01`–`A21`)
- `A01` Login — **D. P. M. M. Dasanayaka**
- `A02` Dashboard — **S. W. Marapana**
- `A03` Customer management — **S. S. Bandarigidage**
- `A04` Customer account CUS-001 — **S. S. Bandarigidage**
- `A05` Add or edit customer — **S. S. Bandarigidage**
- `A06` Loan management — **M. H. B. Premerathna**
- `A07` Create loan — **M. H. B. Premerathna**
- `A08` Pending loan approvals — **M. H. B. Premerathna**
- `A09` Review REQ-0021 — **M. H. B. Premerathna**
- `A10` Loan approved - awaiting disbursement — **M. H. B. Premerathna**
- `A11` Return request for correction — **M. H. B. Premerathna**
- `A12` Pending queue after a decision — **M. H. B. Premerathna**
- `A13` Loan details — **M. H. B. Premerathna**
- `A14` Payments — **S. Keshwin**
- `A15` Receipts and printer — **S. Keshwin**
- `A16` Office printer unavailable — **S. Keshwin**
- `A17` Overdue accounts — **K. D. S. Perera**
- `A18` Debt recovery — **K. D. S. Perera**
- `A19` Reports — **S. W. Marapana**
- `A20` User management — **D. P. M. M. Dasanayaka**
- `A21` Settings and activity logs — **D. P. M. M. Dasanayaka**

### Field-Officer Mobile (`M01`–`M26`)
- `M01` Login — **D. P. M. M. Dasanayaka**
- `M02` Home dashboard — **S. W. Marapana**
- `M03` Loading customer list — **S. S. Bandarigidage**
- `M04` Customer list — **S. S. Bandarigidage**
- `M05` No customer search results — **S. S. Bandarigidage**
- `M06` Add or edit customer — **S. S. Bandarigidage**
- `M07` Customer validation errors — **S. S. Bandarigidage**
- `M08` Customer details — **S. S. Bandarigidage**
- `M09` Loan payment history — **S. W. Marapana**
- `M10` Loan list — **M. H. B. Premerathna**
- `M11` Loan details — **M. H. B. Premerathna**
- `M12` Record payment — **S. Keshwin**
- `M13` Review payment — **S. Keshwin**
- `M14` Saving payment — **S. Keshwin**
- `M15` Payment success — **S. Keshwin**
- `M16` Receipt — **S. Keshwin**
- `M17` Payment pending sync — **S. Keshwin**
- `M18` Home after collection — **S. W. Marapana**
- `M19` Daily collections — **S. W. Marapana**
- `M20` Daily summary — **S. W. Marapana**
- `M21` Overdue customers — **K. D. S. Perera**
- `M22` Day 5 overdue installment — **K. D. S. Perera**
- `M23` Debt recovery — **K. D. S. Perera**
- `M24` Contact history — **K. D. S. Perera**
- `M25` Notifications — **K. D. S. Perera**
- `M26` Profile and settings — **D. P. M. M. Dasanayaka**
