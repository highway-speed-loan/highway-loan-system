package com.highspeedloan.backend.overdue.controller;

import com.highspeedloan.backend.overdue.dto.OverdueDtos.*;
import com.highspeedloan.backend.overdue.service.OverdueService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/overdue")
public class OverdueController {
    private final OverdueService service;
    public OverdueController(OverdueService service) { this.service=service; }
    @GetMapping @PreAuthorize("hasAnyRole('OWNER','DEBT_RECOVERY_OFFICER')")
    public Overview getOverdue() { return service.overview(); }
    @PostMapping("/{loanId}/escalate") @PreAuthorize("hasRole('OWNER')")
    public AccountResult escalate(@PathVariable String loanId) { return service.escalate(loanId); }
}
