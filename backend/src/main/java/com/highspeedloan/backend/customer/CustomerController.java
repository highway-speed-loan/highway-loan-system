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

    CustomerController(CustomerRegistration registration) {
        this.registration = registration;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CustomerResponses.Identity register(@Valid @RequestBody CustomerInput input) {
        return registration.register(input);
    }
}
