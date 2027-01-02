package com.highspeedloan.backend.overdue.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class OverdueDtos {
    private OverdueDtos() {}
    public record Alert(String alertId, String loanId, String customerId, String customerName, String type, String recipient, Instant sentAt, String status) {}
    public record Contact(String contactId, String loanId, String customerId, String officerName, Instant contactDate, String channel, String outcome, BigDecimal promisedAmount, LocalDate nextFollowUpDate, String notes) {}
    public record Account(String loanId, String customerId, String customerName, String nic, String mobile, String email, String address,
                          int missedDays, BigDecimal dailyInstallment, BigDecimal shortfallAmount, BigDecimal remainingBalance,
                          LocalDate lastPaymentDate, String escalationStage, Instant day4EmailSentAt, Instant day5SmsSentAt,
                          String assignedOfficer, String recoveryStatus, LocalDate nextFollowUpDate, boolean inRecoveryQueue) {}
    public record Overview(String referenceDateLabel, List<Account> accounts, List<Alert> alerts, List<Contact> contacts) {}
    public record ContactRequest(String channel, String outcome, BigDecimal promisedAmount, LocalDate nextFollowUpDate, String notes) {}
    public record StatusRequest(String status, LocalDate nextFollowUpDate) {}
    public record AccountResult(Account account, Overview data) {}
    public record ContactResult(Contact contact, Overview data) {}
    public record DataResult(Overview data) {}
}
