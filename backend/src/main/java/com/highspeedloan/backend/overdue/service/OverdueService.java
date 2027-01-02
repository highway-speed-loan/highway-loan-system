package com.highspeedloan.backend.overdue.service;

import com.highspeedloan.backend.overdue.dto.OverdueDtos.*;
import com.highspeedloan.backend.overdue.entity.*;
import com.highspeedloan.backend.overdue.integration.LoanOverdueDataProvider;
import com.highspeedloan.backend.overdue.repository.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.beans.factory.annotation.Value;

@Service
public class OverdueService {
    private final ObjectProvider<LoanOverdueDataProvider> provider; private final OverdueAlertRepository alerts;
    private final RecoveryCaseRepository cases; private final RecoveryContactRepository contacts;
    private final RecoveryService recovery; private final SmsAlertService sms;
    @Value("${overdue.owner.mobile:}") private String ownerMobile;
    public OverdueService(ObjectProvider<LoanOverdueDataProvider> provider, OverdueAlertRepository alerts, RecoveryCaseRepository cases,
                          RecoveryContactRepository contacts, RecoveryService recovery, SmsAlertService sms) {
        this.provider=provider; this.alerts=alerts; this.cases=cases; this.contacts=contacts; this.recovery=recovery; this.sms=sms;
    }
    @Transactional(readOnly = true)
    public Overview overview() {
        var snapshots = provider.getIfAvailable() == null ? List.<LoanOverdueDataProvider.LoanSnapshot>of() : provider.getObject().findDisbursedLoans();
        Map<String,LoanOverdueDataProvider.LoanSnapshot> byId = new HashMap<>(); snapshots.forEach(x -> byId.put(x.loanId(),x));
        var accounts = snapshots.stream().filter(x -> !"SETTLED".equalsIgnoreCase(x.loanStatus())).map(x -> {
            var due = x.installments().stream().filter(i -> !i.paid() && !i.dueDate().isAfter(LocalDate.now())).toList();
            if (due.isEmpty()) return null;
            var sorted = due.stream().sorted(Comparator.comparing(LoanOverdueDataProvider.InstallmentSnapshot::dueDate).reversed()).toList();
            int days=0; BigDecimal shortfall=BigDecimal.ZERO; LocalDate expected=LocalDate.now();
            for (var i:sorted) { if (!i.dueDate().equals(expected)) break; days++; shortfall=shortfall.add(i.amount()); expected=expected.minusDays(1); }
            if(days<4) return null;
            var rc=cases.findByLoanId(x.loanId()).orElse(null); var la=alerts.findByLoanIdOrderByCreatedAtDesc(x.loanId());
            var di=x.installments().stream().findFirst().map(LoanOverdueDataProvider.InstallmentSnapshot::amount).orElse(BigDecimal.ZERO);
            var d4=la.stream().filter(a->a.getType()==OverdueAlert.AlertType.DAY_4_EMAIL_REMINDER).findFirst().orElse(null);
            var d5=la.stream().filter(a->a.getType()==OverdueAlert.AlertType.DAY_5_CUSTOMER_SMS).findFirst().orElse(null);
            String stage=rc!=null?"In Recovery":days>=5?"Day 5 Escalated":"Day 4 Reminder";
            return new Account(x.loanId(),x.customerId(),x.customerName(),"",x.mobile(),x.email(),x.address(),days,di,shortfall,x.remainingBalance(),null,stage,
                d4==null?null:d4.getCreatedAt(),d5==null?null:d5.getCreatedAt(),rc==null?"":Objects.toString(rc.getAssignedOfficerId(),""),
                rc==null?"Active Recovery":rc.getStatus().name().replace('_',' '),rc==null?null:rc.getNextFollowUpDate(),rc!=null);
        }).filter(Objects::nonNull).toList();
        var alertDtos=alerts.findTop100ByOrderByCreatedAtDesc().stream().map(a->{var l=byId.get(a.getLoanId()); return new Alert(String.valueOf(a.getId()),a.getLoanId(),a.getCustomerId(),l==null?"":l.customerName(),label(a.getType()),a.getRecipient(),a.getCreatedAt(),a.getStatus().name().equals("FAILED")?"Queued":a.getStatus().name().substring(0,1)+a.getStatus().name().substring(1).toLowerCase());}).toList();
        var contactDtos=contacts.findAll().stream().sorted(Comparator.comparing(RecoveryContact::getContactedAt).reversed()).limit(100).map(this::contactDto).toList();
        return new Overview(LocalDate.now().toString(),accounts,alertDtos,contactDtos);
    }
    @Transactional
    public AccountResult escalate(String loanId) {
        var p=provider.getIfAvailable(); if(p==null) throw new MissingOverdueRecordException("Loan integration is not configured");
        var loan=p.findDisbursedLoans().stream().filter(x->x.loanId().equals(loanId)).findFirst().orElseThrow(()->new MissingOverdueRecordException("Loan not found: "+loanId));
        recovery.escalate(loanId,loan.customerId()); String msg="Loan "+loanId+" is escalated to debt recovery.";
        sms.deliver(loanId,loan.customerId(),OverdueAlert.AlertType.DAY_5_CUSTOMER_SMS,loan.mobile(),msg);
        sms.deliver(loanId,loan.customerId(),OverdueAlert.AlertType.DAY_5_OWNER_SMS,ownerMobile,msg);
        Overview data=overview();
        return new AccountResult(data.accounts().stream().filter(a->a.loanId().equals(loanId)).findFirst().orElse(null),data);
    }
    public Contact dto(RecoveryContact c) { return contactDto(c); }
    private Contact contactDto(RecoveryContact c) { var r=c.getRecoveryCase(); return new Contact(String.valueOf(c.getId()),r.getLoanId(),r.getCustomerId(),c.getOfficerId(),c.getContactedAt(),c.getChannel().name().replace('_',' '),c.getOutcome().name().replace('_',' '),c.getPromisedAmount(),c.getNextFollowUpDate(),c.getNotes()); }
    private String label(OverdueAlert.AlertType t) { return switch(t) { case DAY_4_EMAIL_REMINDER->"Day 4 Email Reminder"; case DAY_5_CUSTOMER_SMS->"Day 5 Customer SMS"; case DAY_5_OWNER_SMS->"Day 5 Owner SMS"; }; }
}
