package com.highspeedloan.backend.customer;

import java.util.Optional;
import org.springframework.stereotype.Service;

public interface CustomerLookupService {
    record Borrower(String id, String fullName, String nic, String mobile, String email) {}
    Optional<Borrower> find(String customerId);
    record Eligibility(String customerId, int activeLoans, int maxLoans, boolean eligible, int remainingLoanSlots) {}
    Eligibility eligibility(String customerId);
}

@Service
record CustomerLookup(CustomerRepository customers, CustomerRecords records,
        org.springframework.jdbc.core.simple.JdbcClient jdbc) implements CustomerLookupService {
    public Eligibility eligibility(String id) {
        records.require(id);
        int count = jdbc.sql("select count(*) from loans where customer_id = ? and status <> 'SETTLED'")
                .param(id).query(Integer.class).single();
        int limit = CustomerDirectory.MAX_LOANS;
        return new Eligibility(id, count, limit, count < limit, Math.max(0, limit - count));
    }

    public Optional<Borrower> find(String id) {
        return customers.findById(id).map(c -> new Borrower(c.id, c.fullName, c.nic, c.mobile, c.email));
    }
}
