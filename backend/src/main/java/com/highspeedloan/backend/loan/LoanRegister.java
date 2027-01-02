package com.highspeedloan.backend.loan;

import java.math.BigDecimal;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class LoanRegister {
    private final LoanStore store;
    LoanRegister(LoanStore store) { this.store = store; }

    public record Portfolio(List<LoanView> loans, BigDecimal totalPrincipal,
            BigDecimal totalOutstanding) {}

    @Transactional(readOnly = true)
    public Portfolio list(String search, String status, Integer term, String sort) {
        String state = status.strip().toUpperCase(Locale.ROOT);
        if (!Set.of("", "CURRENT", "OVERDUE", "SETTLED").contains(state)
                || (term != null && (term < 1 || term > 5))
                || !Set.of("asc", "desc").contains(sort))
            throw new IllegalArgumentException("Invalid status, term or sort");
        String order = sort.equals("asc") ? "asc" : "desc";
        var rows = store.entityManager().createQuery("""
                from Loan l where (:state = '' or l.status = :state)
                and (:term = 0 or l.termMonths = :term)
                and (locate(:q, lower(l.id)) > 0 or locate(:q, lower(l.customerId)) > 0
                     or locate(:q, lower(l.requestId)) > 0)
                order by l.startDate %s, l.id
                """.formatted(order), Loan.class)
                .setParameter("q", search.strip().toLowerCase(Locale.ROOT))
                .setParameter("term", term == null ? 0 : term)
                .setParameter("state", state).getResultList().stream().map(LoanView::of).toList();
        return new Portfolio(rows,
                rows.stream().map(LoanView::principal).reduce(BigDecimal.ZERO, BigDecimal::add),
                rows.stream().map(LoanView::outstanding).reduce(BigDecimal.ZERO, BigDecimal::add));
    }
}
