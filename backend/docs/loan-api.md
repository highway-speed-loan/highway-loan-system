# Member 03 · 22CIS0270 · A06–A13

Use Java 25 and a dedicated empty PostgreSQL test database. In PowerShell from backend, set SPRING_DATASOURCE_URL (e.g. jdbc:postgresql://localhost:5432/loan_test), SPRING_DATASOURCE_USERNAME and SPRING_DATASOURCE_PASSWORD, then run

```powershell
.\mvnw.cmd test
.\mvnw.cmd spring-boot:run
```

The workflow test mocks customer lookup and uses real PostgreSQL transactions. Rollbacks leave sequence gaps. Use a fresh schema with V1 and V2 present when testing all modules together. Flyway will otherwise skip lower versions after V3.

## REST contract

Base path /api/admin. Once shared security is merged, supply Authorization Bearer JWT. The starter alone has no login or seeded OWNER. Swagger UI is at /swagger-ui.html with shared security.

| Role | Method and path | Body or behavior |
|---|---|---|
| STAFF or OWNER | GET /loans?search=CUS-001&status=Current&term=2&sort=desc | Search by loan, request or customer ID. Totals cover matching rows. Sort by start date asc or desc. |
| STAFF or OWNER | GET /loans/{id} | Loan, schedule and payment summary |
| STAFF or OWNER | POST /loans/preview | {"principal":60000,"termMonths":2} |
| STAFF or OWNER | POST /loans/requests | {"customerId":"CUS-001","principal":60000,"termMonths":2} |
| OWNER | GET /approvals | Pending requests and pendingCount |
| OWNER | GET /approvals/{id} | Borrower, eligibility and preview |
| OWNER | POST /approvals/{id}/approve | No body. Save the request ID for disbursement. |
| OWNER | POST /approvals/{id}/return | {"reason":"Verify borrower address"} |
| OWNER | POST /approvals/{id}/disburse | No body. Returns the live loan. |

Requests and disbursements return 201. Other successes return 200. Invalid terms or reasons return 400, missing records 404 and conflicting decisions or limits 409. Daily amounts round down to cents and the final day collects the remainder. Preview assumes disbursement today in Colombo.

## Integration

- Member 02 can implement LoanCustomerLookup using CustomerLookupService. Without that bean the fallback expects customers(id, full_name, nic). A missing table returns 503. Confirm V2 columns before deployment.
- Member 04 must update installment_schedules.paid_amount and loans.outstanding together and mark fully paid loans SETTLED. The summary totals allocated funds and counts fully paid installments.
- Member 05 marks delinquent loans OVERDUE. Both CURRENT and OVERDUE consume a slot.
- The current App.tsx demo uses local storage. Map termMonths to term, totalRepayable to total, outstanding to balance and uppercase statuses to display labels. Resolve customer names by customerId. Frontend wiring is separate.
