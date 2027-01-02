package com.highspeedloan.backend.loan;

import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/approvals")
@PreAuthorize("hasRole('OWNER')")
public class ApprovalController {
    private final ApprovalQueries queries;
    private final Decisions decisions;
    private final Disbursement disbursement;

    ApprovalController(ApprovalQueries queries, Decisions decisions, Disbursement disbursement) {
        this.queries = queries;
        this.decisions = decisions;
        this.disbursement = disbursement;
    }

    @GetMapping
    public ApprovalQueries.Queue queue() { return queries.pending(); }

    @GetMapping("/{id}")
    public ApprovalQueries.Review review(@PathVariable String id) { return queries.review(id); }

    @PostMapping("/{id}/approve")
    public RequestView approve(@PathVariable String id, Principal actor) {
        return decisions.approve(id, actor.getName());
    }

    @PostMapping("/{id}/return")
    public RequestView sendBack(@PathVariable String id,
            @Valid @RequestBody LoanInputs.Correction correction, Principal actor) {
        return decisions.sendBack(id, actor.getName(), correction.reason());
    }

    @PostMapping("/{id}/disburse")
    @ResponseStatus(HttpStatus.CREATED)
    public LoanView issue(@PathVariable String id, Principal actor) {
        return disbursement.issue(id, actor.getName());
    }
}
