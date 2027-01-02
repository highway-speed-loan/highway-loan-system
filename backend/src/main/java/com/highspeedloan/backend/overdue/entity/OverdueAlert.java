package com.highspeedloan.backend.overdue.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "overdue_alerts", uniqueConstraints = @UniqueConstraint(name="uk_overdue_alert_loan_type", columnNames={"loan_id","type"}), indexes = {
        @Index(name = "idx_overdue_alerts_loan", columnList = "loan_id"),
        @Index(name = "idx_overdue_alerts_created", columnList = "created_at")
})
public class OverdueAlert {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "loan_id", nullable = false, length = 80)
    private String loanId;
    @Column(name = "customer_id", length = 80)
    private String customerId;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 40)
    private AlertType type;
    @Column(nullable = false, length = 320)
    private String recipient;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20)
    private DeliveryStatus status;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
    @Column(name = "failure_reason", length = 1000)
    private String failureReason;

    protected OverdueAlert() {}
    public OverdueAlert(String loanId, String customerId, AlertType type, String recipient, DeliveryStatus status, Instant createdAt, String failureReason) {
        this.loanId = loanId; this.customerId = customerId; this.type = type; this.recipient = recipient;
        this.status = status; this.createdAt = createdAt; this.failureReason = failureReason;
    }
    public Long getId() { return id; }
    public String getLoanId() { return loanId; }
    public String getCustomerId() { return customerId; }
    public AlertType getType() { return type; }
    public String getRecipient() { return recipient; }
    public DeliveryStatus getStatus() { return status; }
    public Instant getCreatedAt() { return createdAt; }
    public String getFailureReason() { return failureReason; }
    public void recordAttempt(DeliveryStatus status, Instant at, String reason) { this.status=status; this.createdAt=at; this.failureReason=reason; }
    public enum AlertType { DAY_4_EMAIL_REMINDER, DAY_5_CUSTOMER_SMS, DAY_5_OWNER_SMS }
    public enum DeliveryStatus { SENT, QUEUED, FAILED }
}
