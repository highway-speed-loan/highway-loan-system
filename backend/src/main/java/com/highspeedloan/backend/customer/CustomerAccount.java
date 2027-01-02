package com.highspeedloan.backend.customer;

import com.fasterxml.jackson.annotation.JsonUnwrapped;
import org.springframework.stereotype.Component;

@Component
record CustomerAccount(CustomerRecords records) {
    record Profile(@JsonUnwrapped CustomerResponses.Identity identity) {}

    Profile get(String id) {
        return new Profile(CustomerResponses.identity(records.require(id)));
    }
}
