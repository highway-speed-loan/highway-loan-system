package com.highspeedloan.backend.overdue.controller;

import com.highspeedloan.backend.overdue.dto.OverdueDtos.*;
import com.highspeedloan.backend.overdue.entity.*;
import com.highspeedloan.backend.overdue.service.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController @RequestMapping("/api/admin/recovery")
public class RecoveryController {
    private final RecoveryService recovery; private final OverdueService overdue;
    public RecoveryController(RecoveryService recovery, OverdueService overdue) { this.recovery=recovery; this.overdue=overdue; }
    @GetMapping @PreAuthorize("hasAnyRole('OWNER','DEBT_RECOVERY_OFFICER')")
    public List<RecoveryCaseView> getCases(@RequestParam(required=false) String status, @RequestParam(required=false) String officer, Authentication auth) {
        boolean restricted=auth!=null && auth.getAuthorities().stream().anyMatch(a->a.getAuthority().equals("ROLE_DEBT_RECOVERY_OFFICER"));
        String who=restricted?auth.getName():officer;
        var state=status==null?null:RecoveryCase.Status.valueOf(status.trim().toUpperCase().replace(' ','_'));
        return recovery.find(state,who,restricted).stream().map(c->new RecoveryCaseView(c.getLoanId(),c.getCustomerId(),c.getStatus().name().replace('_',' '),c.getAssignedOfficerId(),c.getNextFollowUpDate(),c.getContacts().stream().map(overdue::dto).toList())).toList();
    }
    @PostMapping("/{loanId}/contacts") @PreAuthorize("hasAnyRole('OWNER','DEBT_RECOVERY_OFFICER')")
    public ContactResult add(@PathVariable String loanId, @Valid @RequestBody ContactRequest request, Authentication auth) {
        boolean owner=auth!=null && auth.getAuthorities().stream().anyMatch(a->a.getAuthority().equals("ROLE_OWNER"));
        recovery.verifyAccess(loanId,auth==null?null:auth.getName(),owner);
        var c=recovery.addContact(loanId,RecoveryContact.Channel.valueOf(request.channel().trim().toUpperCase().replace(' ','_')),
                RecoveryContact.Outcome.valueOf(request.outcome().trim().toUpperCase().replace(' ','_')),request.promisedAmount(),request.nextFollowUpDate(),request.notes(),auth==null?"":auth.getName());
        return new ContactResult(overdue.dto(c),overdue.overview());
    }
    @PatchMapping("/{loanId}/status") @PreAuthorize("hasAnyRole('OWNER','DEBT_RECOVERY_OFFICER')")
    public DataResult status(@PathVariable String loanId, @Valid @RequestBody StatusRequest request, Authentication auth) {
        boolean owner=auth!=null && auth.getAuthorities().stream().anyMatch(a->a.getAuthority().equals("ROLE_OWNER"));
        recovery.verifyAccess(loanId,auth==null?null:auth.getName(),owner);
        recovery.update(loanId,RecoveryCase.Status.valueOf(request.status().trim().toUpperCase().replace(' ','_')),request.nextFollowUpDate());
        return new DataResult(overdue.overview());
    }
    public record ContactRequest(@NotBlank String channel,@NotBlank String outcome,@DecimalMin("0.00") BigDecimal promisedAmount,LocalDate nextFollowUpDate,@NotBlank @Size(max=2000) String notes) {}
    public record StatusRequest(@NotBlank String status, LocalDate nextFollowUpDate) {}
    public record RecoveryCaseView(String loanId,String customerId,String status,String assignedOfficer,LocalDate nextFollowUpDate,List<Contact> contacts) {}
}
