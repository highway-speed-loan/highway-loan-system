package com.highspeedloan.backend.overdue.service;

import com.highspeedloan.backend.overdue.entity.*;
import com.highspeedloan.backend.overdue.repository.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RecoveryService {
    private final RecoveryCaseRepository cases; private final RecoveryContactRepository contacts;
    public RecoveryService(RecoveryCaseRepository cases, RecoveryContactRepository contacts) { this.cases = cases; this.contacts = contacts; }
    @Transactional(readOnly = true)
    public List<RecoveryCase> find(RecoveryCase.Status status, String officerId, boolean recoveryOfficer) {
        if (recoveryOfficer && (officerId == null || officerId.isBlank())) return List.of();
        if (status != null && recoveryOfficer) return cases.findByStatusAndAssignedOfficerIdOrderByIdDesc(status, officerId);
        if (status != null) return cases.findByStatusOrderByIdDesc(status);
        if (recoveryOfficer) return cases.findByAssignedOfficerIdOrderByIdDesc(officerId);
        return cases.findAllByOrderByIdDesc();
    }
    @Transactional
    public RecoveryContact addContact(String loanId, RecoveryContact.Channel channel, RecoveryContact.Outcome outcome,
                                      java.math.BigDecimal amount, LocalDate followUp, String notes, String officerId) {
        RecoveryCase c = cases.findByLoanId(loanId).orElseThrow(() -> new MissingOverdueRecordException("Recovery case not found for loan " + loanId));
        RecoveryContact contact = contacts.save(new RecoveryContact(c, channel, outcome, Instant.now(), officerId, notes, amount, followUp));
        if (outcome == RecoveryContact.Outcome.PROMISE_TO_PAY) c.setStatus(RecoveryCase.Status.PROMISE_TO_PAY);
        if (outcome == RecoveryContact.Outcome.ESCALATED_TO_OWNER) c.setStatus(RecoveryCase.Status.ESCALATED_TO_OWNER);
        if (followUp != null) c.setNextFollowUpDate(followUp);
        return contact;
    }
    @Transactional
    public RecoveryCase update(String loanId, RecoveryCase.Status status, LocalDate followUp) {
        RecoveryCase c = cases.findByLoanId(loanId).orElseThrow(() -> new MissingOverdueRecordException("Recovery case not found for loan " + loanId));
        c.setStatus(status); c.setNextFollowUpDate(followUp); return c;
    }
    @Transactional(readOnly = true)
    public void verifyAccess(String loanId, String officerId, boolean owner) {
        if (owner) return;
        RecoveryCase c = cases.findByLoanId(loanId).orElseThrow(() -> new MissingOverdueRecordException("Recovery case not found for loan " + loanId));
        if (officerId == null || !officerId.equals(c.getAssignedOfficerId()))
            throw new org.springframework.security.access.AccessDeniedException("Recovery case is not assigned to this officer");
    }
    @Transactional
    public RecoveryCase escalate(String loanId, String customerId) {
        RecoveryCase c = cases.findByLoanId(loanId).orElseGet(() -> cases.save(new RecoveryCase(loanId, customerId)));
        if (c.getStatus() == RecoveryCase.Status.RESOLVED) c.setStatus(RecoveryCase.Status.ACTIVE_RECOVERY);
        return c;
    }
}
