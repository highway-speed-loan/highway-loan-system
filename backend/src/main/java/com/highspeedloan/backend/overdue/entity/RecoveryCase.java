package com.highspeedloan.backend.overdue.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "recovery_cases", uniqueConstraints = @UniqueConstraint(name = "uk_recovery_case_loan", columnNames = "loan_id"), indexes = @Index(name = "idx_recovery_case_status_officer", columnList = "status, assigned_officer_id"))
public class RecoveryCase {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "loan_id", nullable = false, length = 80)
    private String loanId;
    @Column(name = "customer_id", length = 80)
    private String customerId;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 32)
    private Status status = Status.ACTIVE_RECOVERY;
    @Column(name = "assigned_officer_id", length = 80)
    private String assignedOfficerId;
    @Column(name = "next_follow_up_date")
    private LocalDate nextFollowUpDate;
    @OneToMany(mappedBy = "recoveryCase", cascade = CascadeType.ALL, orphanRemoval = false)
    @OrderBy("contactedAt DESC")
    private List<RecoveryContact> contacts = new ArrayList<>();

    protected RecoveryCase() {}
    public RecoveryCase(String loanId, String customerId) { this.loanId = loanId; this.customerId = customerId; }
    public Long getId() { return id; }
    public String getLoanId() { return loanId; }
    public String getCustomerId() { return customerId; }
    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; }
    public String getAssignedOfficerId() { return assignedOfficerId; }
    public void setAssignedOfficerId(String id) { this.assignedOfficerId = id; }
    public LocalDate getNextFollowUpDate() { return nextFollowUpDate; }
    public void setNextFollowUpDate(LocalDate date) { this.nextFollowUpDate = date; }
    public List<RecoveryContact> getContacts() { return contacts; }
    public enum Status { ACTIVE_RECOVERY, PROMISE_TO_PAY, ESCALATED_TO_OWNER, RESOLVED }
}
