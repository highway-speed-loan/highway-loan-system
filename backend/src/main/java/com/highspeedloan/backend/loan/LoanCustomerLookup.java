package com.highspeedloan.backend.loan;

import java.util.Optional;

public interface LoanCustomerLookup {
    record Borrower(String customerId, String fullName, String nic) {}
    Optional<Borrower> find(String customerId);
}
