package com.highspeedloan.backend.customer;

import java.util.Optional;
import org.springframework.stereotype.Service;

public interface CustomerLookupService {
    record Borrower(String id, String fullName, String nic, String mobile, String email) {}
    Optional<Borrower> find(String customerId);
}

@Service
record CustomerLookup(CustomerRepository customers) implements CustomerLookupService {
    public Optional<Borrower> find(String id) {
        return customers.findById(id).map(c -> new Borrower(c.id, c.fullName, c.nic, c.mobile, c.email));
    }
}
