package com.highspeedloan.backend.loan;

import java.time.Instant;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class Disbursement {
    private final LoanStore store;
    private final Origination origination;

    Disbursement(LoanStore store, Origination origination) {
        this.store = store;
        this.origination = origination;
    }

    @Transactional
    public LoanView issue(String id, String actor) {
        var r = store.request(id, true);
        r.require(LoanRequest.APPROVED);
        origination.checkLimit(r.customerId);
        var loan = new Loan();
        loan.id = store.nextId(false);
        loan.requestId = id;
        loan.customerId = r.customerId;
        loan.principal = r.principal;
        loan.termMonths = r.termMonths;
        loan.monthlyRate = r.monthlyRate;
        loan.disbursedAt = Instant.now();
        loan.disbursedBy = actor;
        loan.startDate = loan.disbursedAt.atZone(Origination.ZONE).toLocalDate();
        var plan = RepaymentPlan.calculate(r.principal, r.termMonths, r.monthlyRate, loan.startDate);
        loan.totalRepayable = plan.totalRepayable();
        loan.outstanding = loan.totalRepayable;
        loan.status = "CURRENT";
        store.entityManager().persist(loan);
        for (var due : plan.schedule()) store.entityManager().persist(new InstallmentSchedule(loan.id, due));
        r.status = "DISBURSED";
        return LoanView.of(loan);
    }
}
