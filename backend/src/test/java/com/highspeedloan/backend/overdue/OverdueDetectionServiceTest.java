package com.highspeedloan.backend.overdue;

import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;
import com.highspeedloan.backend.overdue.entity.*;
import com.highspeedloan.backend.overdue.integration.LoanOverdueDataProvider;
import com.highspeedloan.backend.overdue.repository.RecoveryCaseRepository;
import com.highspeedloan.backend.overdue.service.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.ObjectProvider;

class OverdueDetectionServiceTest {
    @SuppressWarnings("unchecked") private final ObjectProvider<LoanOverdueDataProvider> provider=mock(ObjectProvider.class);
    private final EmailAlertService email=mock(EmailAlertService.class);
    private final SmsAlertService sms=mock(SmsAlertService.class);
    private final RecoveryCaseRepository cases=mock(RecoveryCaseRepository.class);
    private final OverdueDetectionService service=new OverdueDetectionService(provider,email,sms,cases);
    private LoanOverdueDataProvider.LoanSnapshot loan(int days,String status) {
        LocalDate today=LocalDate.now(); var schedule=new ArrayList<LoanOverdueDataProvider.InstallmentSnapshot>();
        for(int i=0;i<days;i++) schedule.add(new LoanOverdueDataProvider.InstallmentSnapshot(today.minusDays(i),new BigDecimal("100.00"),false));
        return new LoanOverdueDataProvider.LoanSnapshot("LN-1","CUS-1","Borrower","borrower@example.com","0770000000","address",status,new BigDecimal("1000"),schedule);
    }
    @Test void fourthMissedInstallmentTriggersEmailOnly() {
        when(provider.getIfAvailable()).thenReturn(()->List.of(loan(4,"CURRENT")));
        service.scanDaily();
        verify(email).deliver(eq("LN-1"),eq("CUS-1"),anyString(),eq("borrower@example.com"),contains("4 consecutive"));
        verifyNoInteractions(sms);
    }
    @Test void fifthMissedInstallmentCreatesCaseAndSendsBothSms() {
        when(provider.getIfAvailable()).thenReturn(()->List.of(loan(5,"CURRENT")));
        when(cases.findByLoanId("LN-1")).thenReturn(Optional.empty());
        when(cases.save(any())).thenAnswer(i->i.getArgument(0));
        service.scanDaily();
        verify(cases).save(any(RecoveryCase.class));
        verify(sms).deliver(eq("LN-1"),eq("CUS-1"),eq(OverdueAlert.AlertType.DAY_5_CUSTOMER_SMS),eq("0770000000"),anyString());
        verify(sms).deliver(eq("LN-1"),eq("CUS-1"),eq(OverdueAlert.AlertType.DAY_5_OWNER_SMS),any(),anyString());
    }
    @Test void settledLoanDoesNotSendAlerts() {
        when(provider.getIfAvailable()).thenReturn(()->List.of(loan(6,"SETTLED")));
        service.scanDaily(); verifyNoInteractions(email,sms);
    }
}
