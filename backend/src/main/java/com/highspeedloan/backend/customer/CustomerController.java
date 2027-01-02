package com.highspeedloan.backend.customer;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/customers")
@PreAuthorize("hasAnyRole('OWNER','STAFF')")
class CustomerController {
    private final CustomerRegistration registration;

    private final CustomerUpdates updates;

    CustomerController(CustomerRegistration registration, CustomerUpdates updates) {
        this.registration = registration;
        this.updates = updates;
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('OWNER')")
    public CustomerResponses.Identity update(@PathVariable String id, @Valid @RequestBody CustomerInput input) {
        return updates.update(id, input);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CustomerResponses.Identity register(@Valid @RequestBody CustomerInput input) {
        return registration.register(input);
    }
}
