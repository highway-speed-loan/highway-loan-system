# Payments and receipts (Member 04)

Apply Flyway V4 after V1–V3. Use the existing JDK 25 and PostgreSQL setup in
[customer-api.md](customer-api.md). Run `./mvnw -Dtest=PaymentWorkflowTest test`
with a dedicated empty test database. All five endpoints require an authenticated
OWNER or STAFF. Recovery-only users must use their assigned-case workflow.

## Record and allocate

POST /api/admin/payments with JSON and a fresh Idempotency-Key for each collection.

```json
{"loanId":"LN-1048","amount":1200.00,"method":"Cash"}
```

Use a real disbursed loan ID. Method is Cash or Bank transfer. Amount is a positive
LKR decimal with at most two fractional digits and cannot exceed outstanding.
The optional key is scoped to the signed-in user and limited to 128 characters.
Retry the same payload with the same key for a 200 response containing the existing
payment and receipt. Without a key each submission is a distinct collection.
New payments return 201. Invalid input returns 400, unknown loan/customer 404,
and a conflicting retry, settled loan or inconsistent schedule 409.

The transaction locks the loan and updates the oldest unpaid daily installments
first. Remaining days counts installments with an unpaid portion, including a
partially paid day. A previously overdue loan becomes current when no unpaid
installments precede today in Colombo. A zero balance settles the loan.
PaymentRecorded is published once per new collection. Use a transactional
AFTER_COMMIT listener for downstream processing. Reports can query payments
directly using paid_at, collector_id, loan_id, method and amount. Reprints
do not affect collections. The customer account uses CustomerPayments.recent.

## Read and print

- GET /api/admin/payments returns payments, count, totalCollected, cashTotal and
  bankTransferTotal for the matching rows.
- GET /api/admin/receipts returns the same rows as a list.
- Both accept optional search (payment, receipt, customer ID/name or loan),
  date (YYYY-MM-DD, Asia/Colombo, omit for all dates) and method.
- GET /api/admin/receipts/{receiptId} returns the original snapshot.
- POST /api/admin/receipts/{receiptId}/reprint increments reprintCount and writes
  an activity log with user, receipt, payment, timestamp and copy number.
  Only the returned copy is labelled REPRINT · COPY N. Unknown IDs return 404.

Rows contain paymentId, receiptId, loanId, customerId, customerName, amount,
method, paidAt, collectedBy, balanceAfter, remainingDays, reprintCount,
lastReprintedAt and label. Money is numeric and timestamps have an offset.
Format paidAt in Asia/Colombo for the A14–A16 date and time fields.
Printer availability and physical printing remain client-side concerns.
