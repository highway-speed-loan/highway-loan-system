package com.highspeedloan.backend.overdue.service;

import com.highspeedloan.backend.overdue.entity.OverdueAlert;
import com.highspeedloan.backend.overdue.repository.OverdueAlertRepository;
import java.time.Instant;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class SmsAlertService {
    private static final Logger log = LoggerFactory.getLogger(SmsAlertService.class);
    private final RestClient client = RestClient.create();
    private final OverdueAlertRepository alerts;
    @Value("${overdue.sms.gateway-url:}") private String gatewayUrl;
    @Value("${overdue.sms.api-key:}") private String apiKey;
    public SmsAlertService(OverdueAlertRepository alerts) { this.alerts = alerts; }
    public OverdueAlert deliver(String loanId, String customerId, OverdueAlert.AlertType type, String recipient, String message) {
        OverdueAlert existing = alerts.findByLoanIdAndType(loanId, type).orElse(null);
        if (existing != null && existing.getStatus() == OverdueAlert.DeliveryStatus.SENT) return existing;
        OverdueAlert.DeliveryStatus status = OverdueAlert.DeliveryStatus.FAILED; String failure = null;
        try {
            if (gatewayUrl == null || gatewayUrl.isBlank() || apiKey == null || apiKey.isBlank() || recipient == null || recipient.isBlank()) {
                status = OverdueAlert.DeliveryStatus.QUEUED; failure = "SMS gateway URL, API key, or recipient is not configured";
            } else {
                client.post().uri(gatewayUrl).contentType(MediaType.APPLICATION_JSON).header("Authorization", "Bearer " + apiKey)
                    .body(Map.of("to", recipient, "message", message)).retrieve().toBodilessEntity();
                status = OverdueAlert.DeliveryStatus.SENT;
            }
        } catch (Exception ex) { failure = ex.getMessage(); log.warn("SMS delivery failed for loan {} type {}", loanId, type, ex); }
        if (existing != null) { existing.recordAttempt(status, Instant.now(), failure); return alerts.save(existing); }
        return alerts.save(new OverdueAlert(loanId, customerId, type, recipient == null ? "" : recipient, status, Instant.now(), failure));
    }
}
