package com.highspeedloan.backend.payment;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

/** Consumers should use @TransactionalEventListener(AFTER_COMMIT). */
public record PaymentRecorded(String paymentId, String receiptId, String loanId, String customerId,
        BigDecimal amount, BigDecimal balanceAfter, int remainingDays, String loanStatus,
        OffsetDateTime paidAt) {}
