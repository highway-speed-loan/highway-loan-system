package com.highspeedloan.backend.loan;

import java.time.*;
import java.math.BigDecimal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class Origination {
    static final ZoneId ZONE = ZoneId.of("Asia/Colombo");
    private final LoanStore store;
    private final Borrowers borrowers;

    Origination(LoanStore store, Borrowers borrowers) {
        this.store = store;
        this.borrowers = borrowers;
    }

    RepaymentPlan preview(BigDecimal principal, int term) {
        return RepaymentPlan.calculate(principal, term, RepaymentPlan.RATE, LocalDate.now(ZONE));
    }

    void checkLimit(String customerId) {
        if (store.active(customerId, true) >= 2)
            throw new IllegalStateException("Customer already has two active loans");
    }

    @Transactional
    public RequestView submit(LoanInputs.Submit input, String actor) {
        preview(input.principal(), input.termMonths());
        borrowers.get(input.customerId());
        checkLimit(input.customerId());
        var r = new LoanRequest();
        r.id = store.nextId(true);
        r.customerId = input.customerId();
        r.principal = input.principal();
        r.termMonths = input.termMonths();
        r.monthlyRate = RepaymentPlan.RATE;
        r.submittedAt = Instant.now();
        r.submittedBy = actor;
        r.status = "PENDING";
        store.entityManager().persist(r);
        return RequestView.of(r);
    }
}
