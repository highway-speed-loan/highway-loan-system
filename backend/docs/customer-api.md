# Customer management (22CIS0264)

## Local setup

Use JDK 25, the Maven wrapper and PostgreSQL. Create an empty development database
named highway_loan_db owned by your application role. Use a separate empty
highway_loan_test database for tests. Tests insert synthetic records inside
transactions and advance sequences even when rolled back.

Run in PowerShell 7 from the backend directory. Keep credentials outside the repository.

```powershell
$env:DB_USERNAME = Read-Host 'PostgreSQL role'
$env:DB_PASSWORD = Read-Host 'Database password' -MaskInput
$env:JWT_SECRET = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(64))
$env:BOOTSTRAP_OWNER_ENABLED = 'false'
$env:DB_URL = 'jdbc:postgresql://localhost:5432/highway_loan_test'
.\mvnw.cmd clean package
$env:DB_URL = 'jdbc:postgresql://localhost:5432/highway_loan_db'
.\mvnw.cmd spring-boot:run
```

Generating a new JWT secret invalidates tokens issued with the previous secret.
For a new development database without an owner, set BOOTSTRAP_OWNER_ENABLED to true
for the first application start only. Supply BOOTSTRAP_OWNER_NAME,
BOOTSTRAP_OWNER_EMAIL and BOOTSTRAP_OWNER_PASSWORD (at least 12 characters)
in the environment. Disable bootstrap and clear the bootstrap credentials afterwards.

Flyway applies V1, V2 and V3 on a fresh schema. For a database already on V3,
inspect flyway_schema_history and back up the database first. Test a copy with
SPRING_FLYWAY_OUT_OF_ORDER=true for one startup to apply the missing V2.
Verify successful V2 history and remove the override. Coordinate existing borrower IDs
with the loan team before importing records. When importing explicit CUS numbers,
advance customer_seq beyond imported IDs before allowing registrations.
Never edit migration history or reset a shared database.

## HTTP contract

Sign in with POST /api/auth/login using email and password. Send the returned
accessToken as Authorization: Bearer <token>. Base URL for the following routes
is http://localhost:8080/api/admin/customers. OWNER can use all routes.
STAFF can use all except PUT. Recovery officers have no general directory access.

| Method | Relative path | Response |
|---|---|---|
| GET | / (use base URL without trailing slash) | Array of A03 rows with location, activeLoans and maxLoans |
| POST | base URL | 201 with identity and generated id |
| GET | /{id} | A04 identity, loans, currentBalance, latestLoan, recentPayments |
| PUT | /{id} | Updated identity, preserving id, branch and registration date |
| GET | /{id}/eligibility | customerId, activeLoans, maxLoans, eligible, remainingLoanSlots |
| POST | /{id}/photo | Updated identity with photoUrl |
| GET | /{id}/photo | JPEG or PNG bytes with no-store caching |

Directory example: `?q=Colin&filter=eligible&sort=registeredDate&direction=desc`.
Search checks name, ID, NIC and mobile. Filters are all, active_loans and eligible.
Sort by id (default), name or registeredDate. Directions are asc and desc.

POST and PUT accept the same JSON shape. Email and district are optional.
PUT replaces omitted optional values with empty strings.

```json
{
  "name": "Example Customer",
  "nic": "199912345678",
  "mobile": "077 111 2222",
  "email": "customer@example.org",
  "street": "Example Street",
  "city": "Colombo",
  "district": "Colombo"
}
```

NIC accepts 12 digits or 9 digits plus V/X. Mobile accepts 07 or +947 prefixes.
Duplicate NIC returns 409. Invalid fields return 400. Missing records return 404.
Register first and use the returned id for a separate multipart POST with part
name file. Send image/png or image/jpeg, up to 5 MiB and 20 million pixels.
Larger files return 413. The servlet defaults in customer-upload.properties apply
application-wide (5 MiB per file, 6 MiB per request, lazy parsing).
CUSTOMER_PHOTO_DIR overrides the default user-home .highway-loan/photos directory.
Restrict directory access to the backend account. Back up files with the database.

## Integration and viva notes

- A03, A04 and A05 currently use sample data. Replace sample reads with authenticated
  API calls when connecting React. Fetch photoUrl with the bearer header as a blob.
  The path already starts with /api. Avoid adding the prefix twice.
- The database sequence prevents simultaneous requests from sharing a number.
  The unique NIC constraint protects concurrent registrations.
- LoanCustomerLookup delegates to CustomerLookupService. CURRENT and OVERDUE
  count toward two slots. SETTLED stays in history. Final enforcement belongs
  to loan approval and disbursement because counts can change after a lookup.
- To supply recent receipts, register a CustomerPayments bean returning the newest
  five payments first. Absence of a provider yields an empty array.
- The photo lock serializes replacements. A transaction callback deletes the old
  file after commit or removes the replacement on rollback.
- Run `.\mvnw.cmd "-Dtest=CustomerApiTest,CustomerWorkflowTest" test` against the test
  directory's dedicated PostgreSQL database. To verify real multipart handling,
  upload a PNG, replace it, fetch the new bytes, then check that an oversized
  upload returns 413 and leaves the prior photo intact.
