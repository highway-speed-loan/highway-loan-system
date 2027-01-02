package com.highspeedloan.backend.customer;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

record CustomerFilter(int minimum, int maximum) {
    static CustomerFilter parse(String filter) {
        return switch (filter) {
            case "all" -> new CustomerFilter(0, Integer.MAX_VALUE);
            case "active_loans" -> new CustomerFilter(1, Integer.MAX_VALUE);
            case "eligible" -> new CustomerFilter(0, CustomerDirectory.MAX_LOANS - 1);
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown customer filter");
        };
    }
}
