package com.highspeedloan.backend.loan;

import java.math.BigDecimal;
import java.time.*;

public record LoanView(String id, String requestId, String customerId, BigDecimal principal,
        int termMonths, BigDecimal monthlyRate, BigDecimal totalRepayable, BigDecimal outstanding,
        String status, LocalDate startDate, Instant disbursedAt, String disbursedBy) {
    static LoanView of(Loan l) {
        return new LoanView(l.id, l.requestId, l.customerId, l.principal, l.termMonths,
                l.monthlyRate, l.totalRepayable, l.outstanding, l.status, l.startDate,
                l.disbursedAt, l.disbursedBy);
    }
}
