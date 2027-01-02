package com.highspeedloan.backend.loan;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.*;

@Entity
@Table(name = "loan_requests")
public class LoanRequest {
    @Id String id;
    String customerId;
    BigDecimal principal;
    int termMonths;
    BigDecimal monthlyRate;
    String status;
    String submittedBy;
    Instant submittedAt;
    String reviewedBy;
    Instant reviewedAt;
    String reason;

    static final String APPROVED = "APPROVED_AWAITING_DISBURSEMENT";

    void require(String expected) {
        if (!expected.equals(status)) throw new IllegalStateException("Request is " + status);
    }

    void review(String reviewer, String correction) {
        require("PENDING");
        if (correction != null && correction.isBlank())
            throw new IllegalArgumentException("Correction reason required");
        reviewedBy = reviewer;
        reviewedAt = Instant.now();
        reason = correction == null ? null : correction.strip();
        status = reason == null ? APPROVED : "RETURNED";
    }
}
