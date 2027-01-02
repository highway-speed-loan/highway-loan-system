package com.highspeedloan.backend.customer;

import org.springframework.stereotype.Component;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@Component
record CustomerDetails(CustomerRepository customers) {
    void apply(Customer customer, CustomerInput input) {
        if (customers.existsByNicAndIdNot(input.nic(), customer.id))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "NIC already registered");
        customer.fullName = input.name();
        customer.nic = input.nic();
        customer.mobile = input.mobile();
        customer.email = input.email();
        customer.street = input.street();
        customer.city = input.city();
        customer.district = input.district();
    }
}
