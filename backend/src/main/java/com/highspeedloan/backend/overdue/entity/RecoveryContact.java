package com.highspeedloan.backend.overdue.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "recovery_contacts", indexes = @Index(name = "idx_recovery_contact_case_date", columnList = "recovery_case_id, contacted_at"))
public class RecoveryContact {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "recovery_case_id", nullable = false)
    private RecoveryCase recoveryCase;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 24)
    private Channel channel;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 32)
    private Outcome outcome;
    @Column(name = "contacted_at", nullable = false)
    private Instant contactedAt;
    @Column(name = "officer_id", nullable = false, length = 80)
    private String officerId;
    @Column(nullable = false, length = 2000)
    private String notes;
    @Column(name = "promised_amount", precision = 12, scale = 2)
    private BigDecimal promisedAmount;
    @Column(name = "next_follow_up_date")
    private LocalDate nextFollowUpDate;

    protected RecoveryContact() {}
    public RecoveryContact(RecoveryCase recoveryCase, Channel channel, Outcome outcome, Instant contactedAt, String officerId, String notes, BigDecimal promisedAmount, LocalDate nextFollowUpDate) {
        this.recoveryCase = recoveryCase; this.channel = channel; this.outcome = outcome; this.contactedAt = contactedAt;
        this.officerId = officerId; this.notes = notes; this.promisedAmount = promisedAmount; this.nextFollowUpDate = nextFollowUpDate;
    }
    public Long getId() { return id; }
    public RecoveryCase getRecoveryCase() { return recoveryCase; }
    public Channel getChannel() { return channel; }
    public Outcome getOutcome() { return outcome; }
    public Instant getContactedAt() { return contactedAt; }
    public String getOfficerId() { return officerId; }
    public String getNotes() { return notes; }
    public BigDecimal getPromisedAmount() { return promisedAmount; }
    public LocalDate getNextFollowUpDate() { return nextFollowUpDate; }
    public enum Channel { PHONE_CALL, FIELD_VISIT, SMS, EMAIL }
    public enum Outcome { PROMISE_TO_PAY, NO_ANSWER, PARTIAL_PAYMENT_ARRANGED, UNABLE_TO_PAY, ESCALATED_TO_OWNER }
}
