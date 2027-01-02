package com.highspeedloan.backend.customer;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/customers/{id}")
@PreAuthorize("hasAnyRole('OWNER','STAFF')")
class CustomerAccountController {
    private final CustomerAccount accounts;

    CustomerAccountController(CustomerAccount accounts) {
        this.accounts = accounts;
    }

    @GetMapping
    public CustomerAccount.Profile profile(@PathVariable String id) {
        return accounts.get(id);
    }
}
