package com.highspeedloan.backend.customer;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/customers/{id}")
@PreAuthorize("hasAnyRole('OWNER','STAFF')")
class CustomerAccountController {
    private final CustomerAccount accounts;

    private final CustomerLookupService lookup;

    CustomerAccountController(CustomerAccount accounts, CustomerLookupService lookup) {
        this.accounts = accounts;
        this.lookup = lookup;
    }

    @GetMapping("/eligibility")
    public CustomerLookupService.Eligibility eligibility(@PathVariable String id) {
        return lookup.eligibility(id);
    }

    @GetMapping
    public CustomerAccount.Profile profile(@PathVariable String id) {
        return accounts.get(id);
    }
}
