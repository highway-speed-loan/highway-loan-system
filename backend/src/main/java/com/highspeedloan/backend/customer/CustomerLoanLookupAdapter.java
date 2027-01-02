package com.highspeedloan.backend.customer;

import com.highspeedloan.backend.loan.LoanCustomerLookup;
import java.util.Optional;
import org.springframework.stereotype.Component;

@Component
record CustomerLoanLookupAdapter(CustomerLookupService customers) implements LoanCustomerLookup {
    public Optional<Borrower> find(String id) {
        return customers.find(id).map(c -> new Borrower(c.id(), c.fullName(), c.nic()));
    }
}
