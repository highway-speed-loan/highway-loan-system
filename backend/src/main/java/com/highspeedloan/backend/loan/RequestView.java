package com.highspeedloan.backend.loan;

import java.math.BigDecimal;
import java.time.Instant;

public record RequestView(String id, String customerId, BigDecimal principal, int termMonths,
        BigDecimal monthlyRate, String status, String submittedBy, Instant submittedAt,
        String reviewedBy, Instant reviewedAt, String reason) {
    static RequestView of(LoanRequest r) {
        return new RequestView(r.id, r.customerId, r.principal, r.termMonths, r.monthlyRate,
                r.status, r.submittedBy, r.submittedAt, r.reviewedBy, r.reviewedAt, r.reason);
    }
}
