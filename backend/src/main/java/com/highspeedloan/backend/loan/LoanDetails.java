package com.highspeedloan.backend.loan;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class LoanDetails {
    private final LoanStore store;
    LoanDetails(LoanStore store) { this.store = store; }

    public record Row(int installmentNo, LocalDate dueDate, BigDecimal amount, BigDecimal paidAmount) {}
    public record PaymentSummary(BigDecimal totalPaid, long installmentsPaid, BigDecimal outstanding) {}
    public record Details(LoanView loan, List<Row> schedule, PaymentSummary paymentSummary) {}

    @Transactional(readOnly = true)
    public Details get(String id) {
        Loan loan = store.entityManager().find(Loan.class, id);
        if (loan == null) throw new NoSuchElementException("Unknown loan");
        var schedule = store.entityManager().createQuery("""
                from InstallmentSchedule where loanId = :id order by installmentNo
                """, InstallmentSchedule.class).setParameter("id", id).getResultList().stream()
                .map(i -> new Row(i.installmentNo, i.dueDate, i.amount, i.paidAmount)).toList();
        var paid = schedule.stream().map(Row::paidAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        long count = schedule.stream().filter(i -> i.amount.compareTo(i.paidAmount) == 0).count();
        return new Details(LoanView.of(loan), schedule, new PaymentSummary(paid, count, loan.outstanding));
    }
}
