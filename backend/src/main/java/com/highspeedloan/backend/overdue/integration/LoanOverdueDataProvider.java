package com.highspeedloan.backend.overdue.integration;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Adapter contract for Member 03/04 data; implement against their canonical services. */
public interface LoanOverdueDataProvider {
    List<LoanSnapshot> findDisbursedLoans();
    record LoanSnapshot(String loanId, String customerId, String customerName, String email, String mobile,
                        String address, String loanStatus, BigDecimal remainingBalance,
                        List<InstallmentSnapshot> installments) {}
    record InstallmentSnapshot(LocalDate dueDate, BigDecimal amount, boolean paid) {}
}
