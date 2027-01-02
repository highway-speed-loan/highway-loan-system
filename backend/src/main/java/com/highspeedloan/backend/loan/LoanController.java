package com.highspeedloan.backend.loan;

import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/loans")
@PreAuthorize("hasAnyRole('OWNER','STAFF')")
public class LoanController {
    private final LoanRegister register;
    private final LoanDetails details;
    private final Origination origination;

    LoanController(LoanRegister register, LoanDetails details, Origination origination) {
        this.register = register;
        this.details = details;
        this.origination = origination;
    }

    @GetMapping
    public LoanRegister.Portfolio list(@RequestParam(defaultValue="") String search,
            @RequestParam(defaultValue="") String status, @RequestParam(required=false) Integer term,
            @RequestParam(defaultValue="desc") String sort) {
        return register.list(search, status, term, sort);
    }

    @GetMapping("/{id}")
    public LoanDetails.Details details(@PathVariable String id) {
        return details.get(id);
    }

    @PostMapping("/preview")
    public RepaymentPlan preview(@Valid @RequestBody LoanInputs.Preview input) {
        return origination.preview(input.principal(), input.termMonths());
    }

    @PostMapping("/requests")
    @ResponseStatus(HttpStatus.CREATED)
    public RequestView submit(@Valid @RequestBody LoanInputs.Submit input, Principal actor) {
        return origination.submit(input, actor.getName());
    }
}
