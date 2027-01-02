package com.highspeedloan.backend.customer;

import com.fasterxml.jackson.annotation.JsonUnwrapped;
import java.math.BigDecimal;
import java.text.NumberFormat;
import java.util.*;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
record CustomerAccount(CustomerRecords records, JdbcClient jdbc, Optional<CustomerPayments> payments) {
    record Profile(@JsonUnwrapped CustomerResponses.Identity identity, int activeLoans, int maxLoans,
                   String currentBalance, String latestLoan, List<Loan> loans,
                   List<CustomerPayments.Payment> recentPayments) {}
    record Loan(String id, String status, String balance, String subtitle) {}
    record Balance(String id, String status, BigDecimal outstanding) {
        boolean active() {
            return !"SETTLED".equals(status);
        }

        Loan view() {
            return new Loan(id, active() ? "Active" : "Settled", money(outstanding),
                    active() ? "Outstanding balance" : "Excluded from active-loan limit");
        }
    }

    private static String money(BigDecimal amount) {
        return "LKR " + NumberFormat.getNumberInstance(Locale.US).format(amount);
    }

    Profile get(String id) {
        var identity = CustomerResponses.identity(records.require(id));
        var loans = jdbc.sql("""
                select id, status, outstanding from loans where customer_id = ?
                order by disbursed_at desc, id desc
                """).param(id).query(Balance.class).list();
        var active = loans.stream().filter(Balance::active).toList();
        var total = active.stream().map(Balance::outstanding).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new Profile(identity, active.size(), CustomerDirectory.MAX_LOANS, money(total),
                loans.isEmpty() ? "" : loans.getFirst().id(), loans.stream().map(Balance::view).toList(),
                payments.map(source -> source.recent(id, 5)).orElseGet(List::of));
    }
}
