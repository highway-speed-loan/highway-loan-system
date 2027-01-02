package com.highspeedloan.backend.customer;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class CustomerUpdates {
    private final CustomerRecords records;
    private final CustomerDetails details;

    CustomerUpdates(CustomerRecords records, CustomerDetails details) {
        this.records = records;
        this.details = details;
    }

    @Transactional
    public CustomerResponses.Identity update(String id, CustomerInput input) {
        var customer = records.require(id);
        details.apply(customer, input);
        records.repository().flush();
        return CustomerResponses.identity(customer);
    }
}
