package com.highspeedloan.backend.overdue;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import com.highspeedloan.backend.overdue.entity.OverdueAlert;
import com.highspeedloan.backend.overdue.repository.OverdueAlertRepository;
import com.highspeedloan.backend.overdue.service.SmsAlertService;
import java.time.Instant;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

class SmsAlertServiceTest {
    @Test void missingGatewayIsQueuedAndPreviouslySentAlertIsNotResent() {
        OverdueAlertRepository repo=mock(OverdueAlertRepository.class);
        when(repo.findByLoanIdAndType("L",OverdueAlert.AlertType.DAY_5_CUSTOMER_SMS)).thenReturn(Optional.empty());
        when(repo.save(any())).thenAnswer(i->i.getArgument(0));
        SmsAlertService service=new SmsAlertService(repo);
        OverdueAlert queued=service.deliver("L","C",OverdueAlert.AlertType.DAY_5_CUSTOMER_SMS,"0770000000","notice");
        assertEquals(OverdueAlert.DeliveryStatus.QUEUED,queued.getStatus());

        OverdueAlert sent=new OverdueAlert("L","C",OverdueAlert.AlertType.DAY_5_CUSTOMER_SMS,"0770000000",OverdueAlert.DeliveryStatus.SENT,Instant.now(),null);
        when(repo.findByLoanIdAndType("L",OverdueAlert.AlertType.DAY_5_CUSTOMER_SMS)).thenReturn(Optional.of(sent));
        ReflectionTestUtils.setField(service,"gatewayUrl","https://invalid.invalid");
        ReflectionTestUtils.setField(service,"apiKey","secret-for-test");
        assertSame(sent,service.deliver("L","C",OverdueAlert.AlertType.DAY_5_CUSTOMER_SMS,"0770000000","notice"));
        verify(repo,times(1)).save(any());
    }
}
