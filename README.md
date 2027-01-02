# Highway Speed Loan

A staff-facing loan and collections management system for Highway Speed Loan's Colombo branch. The project brings borrower records, loan origination, daily collections, overdue follow-up, and financial reporting into one web platform.

> This repository contains both the React frontend and the Spring Boot backend. The frontend can run with demo data; backend integration is being developed by domain module.

## Contents

- [Project at a glance](#project-at-a-glance)
- [Features](#features)
- [Architecture](#architecture)
- [Technology](#technology)
- [Run locally](#run-locally)
- [Business rules](#business-rules)
- [API and integration](#api-and-integration)
- [Project documentation](#project-documentation)

## Project at a glance

| | |
|---|---|
| **Project** | Highway Speed Loan – Transaction Management System |
| **Course** | IS5109 – IS Project for Community |
| **Team** | CIS Group 10, Department of Computing & Information Systems, Sabaragamuwa University of Sri Lanka |
| **Primary users** | Owners / administrators, field officers, and debt recovery officers |
| **Currency and locale** | Sri Lankan Rupees (LKR), Colombo branch |

The application has two staff experiences:

- **Admin desktop:** borrower and loan administration, approvals, payment oversight, receipts, overdue recovery, reports, users, and settings.
- **Field-officer mobile web:** borrower lookup, loan requests, daily payment collection, receipts, and recovery follow-up.

There is no borrower-facing mobile application. Receipt printing is handled by the client interface; the backend provides the receipt data and reprint history.

## Features

- Borrower profiles, eligibility checks, and loan lifecycle management.
- Loan request review, approval/return workflow, and controlled disbursement.
- Daily installment schedules and payment/receipt workflows.
- Overdue reminders, debt recovery case tracking, and contact history.
- Dashboard and financial reporting for collections, disbursements, and defaults.
- Role-aware staff workflows for owners, field staff, and debt recovery officers.
- Responsive web interface with demo-data fallback for local UI development.

**Implementation note:** the frontend currently includes demo/local-data behavior, and the backend is being integrated by feature area. Not every screen or capability is necessarily backed by a live API yet; see the team task and API documents for the current contracts.

## Architecture

```text
highway-loan-system/
├── backend/       Spring Boot REST API, persistence, migrations, and tests
├── frontend/      React web application and client-side demo data
└── README.md
```

The frontend is a single-page application. Its API client reads `VITE_API_BASE_URL`; leaving that variable empty enables the frontend's local demo/fallback behavior where supported.

The backend is organized around domain modules. Its target persistence layer is PostgreSQL with Spring Data JPA and Flyway migrations. Backend modules and shared security/integration work are tracked in the team documentation.

## Technology

| Area | Stack |
|---|---|
| Frontend | React 19, TypeScript 6, Vite 8, React Router, Lucide React, CSS |
| Backend | Java 25, Spring Boot 4.2.1, Maven |
| Persistence | PostgreSQL, Spring Data JPA, Flyway |
| Security | Spring Security, JWT (JJWT), role-based access control |
| API documentation | SpringDoc OpenAPI / Swagger UI |
| Report exports | OpenPDF (PDF), Apache POI (Excel) |

The frontend uses regular CSS; Tailwind CSS is not installed.

## Run locally

### Prerequisites

- Node.js and npm compatible with the Vite version in `frontend/package.json`.
- Java 25 for the backend.
- PostgreSQL for backend runtime and integration tests.

### Frontend

In PowerShell, from the repository root:

```powershell
cd frontend
npm ci
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

To point the frontend at a running backend, copy the example environment file and edit the API base URL:

```powershell
Copy-Item frontend\.env.example frontend\.env.local
```

Set the following in `frontend/.env.local`:

```dotenv
VITE_API_BASE_URL=http://localhost:8080/api
```

Leave it empty to use demo/fallback data. Do not commit local environment files or credentials.

Frontend checks:

```powershell
cd frontend
npm run build
npm run lint
```

### Backend

Create a PostgreSQL database for development, then open a separate PowerShell terminal:

```powershell
cd backend
$env:SPRING_DATASOURCE_URL = "jdbc:postgresql://localhost:5432/highway_loan"
$env:SPRING_DATASOURCE_USERNAME = "your_local_db_user"
$env:SPRING_DATASOURCE_PASSWORD = "your_local_db_password"
.\mvnw.cmd spring-boot:run
```

The API listens on port `8080` by default. Keep credentials in environment variables or an ignored local configuration file, never in source control.

Backend verification:

```powershell
.\mvnw.cmd test-compile
.\mvnw.cmd test
```

The loan workflow tests use PostgreSQL transactions. Configure a dedicated test database before running the full suite, and ensure the migrations required by the integrated modules are available. See the [loan API setup notes](backend/docs/loan-api.md).

## Business rules

- Use LKR for monetary values and `BigDecimal` / PostgreSQL `NUMERIC(12,2)` for backend calculations.
- A borrower may have at most **two active loans**. `CURRENT` and `OVERDUE` count as active; `SETTLED` does not.
- Loan terms are **1–5 calendar months**, using **10% flat monthly interest** under the standard terms.
- Daily collections are scheduled for every calendar day, starting the day after disbursement. Any rounding remainder belongs to the final installment.
- Approval is separate from disbursement. Only an authorized owner approves or returns a request; disbursement creates the loan and its schedule.
- Payments, loan balance changes, and receipt creation must be handled consistently and transactionally. Retries must not double-charge a borrower.
- Day 4 overdue handling is a reminder; Day 5 is the escalation and debt-recovery handoff.

The server is the source of truth for business rules; frontend validation is for user experience and must not replace backend validation.

## API and integration

- Frontend API base: `http://localhost:8080/api`
- Backend API routes use `/api/**`; the loan module's admin routes are under `/api/admin/loans` and `/api/admin/approvals`.
- Swagger UI: `http://localhost:8080/swagger-ui.html` when the backend and its required configuration are available.
- The frontend API client sends a bearer token when one is present in browser storage. Authentication and shared security configuration are part of backend integration; consult the module docs for current availability and test setup.

## Project documentation

- [Backend overview](backend/context/project-overview.md)
- [Backend team task allocation](backend/context/backend-team-tasks.md)
- [Loan API contract and local test setup](backend/docs/loan-api.md)
- [Frontend overview](frontend/context/project-overview.md)
- [Frontend team task allocation](frontend/context/frontend-team-tasks.md)
