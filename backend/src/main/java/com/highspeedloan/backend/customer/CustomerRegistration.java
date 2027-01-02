package com.highspeedloan.backend.customer;

import jakarta.persistence.EntityManager;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import static com.highspeedloan.backend.customer.CustomerResponses.*;

@Service
class CustomerRegistration {
    private final EntityManager db;
    private final CustomerIds ids;
    private final CustomerDetails details;

    CustomerRegistration(EntityManager db, CustomerIds ids, CustomerDetails details) {
        this.db = db;
        this.ids = ids;
        this.details = details;
    }

    @Transactional
    public Identity register(CustomerInput input) {
        var customer = new Customer();
        customer.id = ids.next();
        customer.branch = "Colombo";
        details.apply(customer, input);
        db.persist(customer);
        db.flush();
        return identity(customer);
    }
}
