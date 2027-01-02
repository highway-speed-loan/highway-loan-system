package com.highspeedloan.backend.loan;

import java.time.LocalDate;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class ApprovalQueries {
    private final LoanStore store;
    private final Borrowers borrowers;

    ApprovalQueries(LoanStore store, Borrowers borrowers) {
        this.store = store;
        this.borrowers = borrowers;
    }

    public record Queue(int pendingCount, List<RequestView> requests) {}
    public record Review(RequestView request, LoanCustomerLookup.Borrower borrower,
            int activeLoans, int maxActiveLoans, boolean eligible, RepaymentPlan preview) {}

    public Queue pending() {
        var rows = store.entityManager().createQuery("""
                from LoanRequest where status = 'PENDING' order by submittedAt, id
                """, LoanRequest.class).getResultList().stream().map(RequestView::of).toList();
        return new Queue(rows.size(), rows);
    }

    public Review review(String id) {
        var r = store.request(id, false);
        int active = store.active(r.customerId, false);
        return new Review(RequestView.of(r), borrowers.get(r.customerId), active, 2, active < 2,
                RepaymentPlan.calculate(r.principal, r.termMonths, r.monthlyRate,
                        LocalDate.now(Origination.ZONE)));
    }
}
