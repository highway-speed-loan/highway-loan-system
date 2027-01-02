package com.highspeedloan.backend.overdue.service;

import com.highspeedloan.backend.overdue.entity.OverdueAlert;
import com.highspeedloan.backend.overdue.repository.OverdueAlertRepository;
import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailAlertService {
    private static final Logger log = LoggerFactory.getLogger(EmailAlertService.class);
    private final ObjectProvider<JavaMailSender> sender;
    private final OverdueAlertRepository alerts;
    @Value("${overdue.mail.from:}") private String from;
    public EmailAlertService(ObjectProvider<JavaMailSender> sender, OverdueAlertRepository alerts) { this.sender = sender; this.alerts = alerts; }
    public OverdueAlert deliver(String loanId, String customerId, String customerName, String recipient, String message) {
        OverdueAlert existing = alerts.findByLoanIdAndType(loanId, OverdueAlert.AlertType.DAY_4_EMAIL_REMINDER).orElse(null);
        if (existing != null && existing.getStatus() == OverdueAlert.DeliveryStatus.SENT) return existing;
        OverdueAlert.DeliveryStatus result = OverdueAlert.DeliveryStatus.FAILED;
        String failure = null;
        try {
            JavaMailSender mail = sender.getIfAvailable();
            if (mail == null || recipient == null || recipient.isBlank() || from == null || from.isBlank()) {
                result = OverdueAlert.DeliveryStatus.QUEUED;
                failure = "SMTP sender, sender address, or recipient is not configured";
            } else {
                SimpleMailMessage email = new SimpleMailMessage(); email.setFrom(from); email.setTo(recipient);
                email.setSubject("Highway Speed Loan: overdue installment reminder"); email.setText(message); mail.send(email);
                result = OverdueAlert.DeliveryStatus.SENT;
            }
        } catch (Exception ex) { failure = ex.getMessage(); log.warn("Day 4 email failed for loan {}", loanId, ex); }
        if (existing != null) { existing.recordAttempt(result, Instant.now(), failure); return alerts.save(existing); }
        return alerts.save(new OverdueAlert(loanId, customerId, OverdueAlert.AlertType.DAY_4_EMAIL_REMINDER, recipient == null ? "" : recipient, result, Instant.now(), failure));
    }
}
