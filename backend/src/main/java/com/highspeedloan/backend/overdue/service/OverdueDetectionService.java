package com.highspeedloan.backend.overdue.service;

import com.highspeedloan.backend.overdue.entity.OverdueAlert;
import com.highspeedloan.backend.overdue.entity.RecoveryCase;
import com.highspeedloan.backend.overdue.integration.LoanOverdueDataProvider;
import com.highspeedloan.backend.overdue.repository.RecoveryCaseRepository;
import java.time.LocalDate;
import java.util.Comparator;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.beans.factory.annotation.Value;

@Service
public class OverdueDetectionService {
    private static final Logger log = LoggerFactory.getLogger(OverdueDetectionService.class);
    private final ObjectProvider<LoanOverdueDataProvider> loanProvider;
    private final EmailAlertService email;
    private final SmsAlertService sms;
    private final RecoveryCaseRepository cases;
    @Value("${overdue.owner.mobile:}") private String ownerMobile;
    public OverdueDetectionService(ObjectProvider<LoanOverdueDataProvider> loanProvider, EmailAlertService email, SmsAlertService sms, RecoveryCaseRepository cases) {
        this.loanProvider = loanProvider; this.email = email; this.sms = sms; this.cases = cases;
    }
    @Scheduled(cron = "${overdue.scan.cron:0 0 8 * * *}", zone = "${overdue.scan.zone:Asia/Colombo}")
    @Transactional
    public void scanDaily() {
        LoanOverdueDataProvider provider = loanProvider.getIfAvailable();
        if (provider == null) { log.info("Overdue scan skipped: LoanOverdueDataProvider is not installed"); return; }
        for (var loan : provider.findDisbursedLoans()) {
            if ("SETTLED".equalsIgnoreCase(loan.loanStatus())) continue;
            var missed = loan.installments().stream().filter(i -> !i.paid() && !i.dueDate().isAfter(LocalDate.now()))
                .sorted(Comparator.comparing(LoanOverdueDataProvider.InstallmentSnapshot::dueDate).reversed()).toList();
            int consecutive = 0; var shortfall = java.math.BigDecimal.ZERO; LocalDate expected = LocalDate.now();
            for (var installment : missed) {
                if (!installment.dueDate().equals(expected)) break;
                consecutive++; shortfall = shortfall.add(installment.amount()); expected = expected.minusDays(1);
            }
            if (consecutive >= 4) email.deliver(loan.loanId(), loan.customerId(), loan.customerName(), loan.email(),
                "Dear " + loan.customerName() + ", loan " + loan.loanId() + " has " + consecutive + " consecutive missed daily installments. Please contact Highway Speed Loan.");
            if (consecutive >= 5) {
                cases.findByLoanId(loan.loanId()).orElseGet(() -> cases.save(new RecoveryCase(loan.loanId(), loan.customerId())));
                String msg = "Loan " + loan.loanId() + " has reached five consecutive missed daily installments and is being escalated for recovery.";
                sms.deliver(loan.loanId(), loan.customerId(), OverdueAlert.AlertType.DAY_5_CUSTOMER_SMS, loan.mobile(), msg);
                sms.deliver(loan.loanId(), loan.customerId(), OverdueAlert.AlertType.DAY_5_OWNER_SMS, ownerMobile, msg);
            }
        }
    }
}
