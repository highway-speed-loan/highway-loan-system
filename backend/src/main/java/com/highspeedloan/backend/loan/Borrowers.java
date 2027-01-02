package com.highspeedloan.backend.loan;

import java.util.NoSuchElementException;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import com.highspeedloan.backend.loan.LoanCustomerLookup.Borrower;

@Component
record Borrowers(ObjectProvider<LoanCustomerLookup> lookup, JdbcClient jdbc) {
    Borrower get(String id) {
        var service = lookup.getIfAvailable();
        if (service != null) return service.find(id).orElseThrow(Borrowers::missing);
        if (!jdbc.sql("select to_regclass('customers') is not null").query(Boolean.class).single())
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE, "Customer module unavailable");
        return jdbc.sql("select id, full_name, nic from customers where id = ?").param(id)
                .query((rs, n) -> new Borrower(rs.getString(1), rs.getString(2), rs.getString(3)))
                .optional().orElseThrow(Borrowers::missing);
    }

    private static NoSuchElementException missing() {
        return new NoSuchElementException("Unknown customer");
    }
}
