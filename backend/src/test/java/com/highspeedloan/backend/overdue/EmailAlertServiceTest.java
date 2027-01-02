package com.highspeedloan.backend.overdue;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import com.highspeedloan.backend.overdue.entity.OverdueAlert;
import com.highspeedloan.backend.overdue.repository.OverdueAlertRepository;
import com.highspeedloan.backend.overdue.service.EmailAlertService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.util.ReflectionTestUtils;

class EmailAlertServiceTest {
    @SuppressWarnings("unchecked") @Test void failedEmailIsRecordedAndRetried() {
        ObjectProvider<JavaMailSender> provider=mock(ObjectProvider.class); JavaMailSender sender=mock(JavaMailSender.class);
        when(provider.getIfAvailable()).thenReturn(sender);
        OverdueAlertRepository repo=mock(OverdueAlertRepository.class);
        OverdueAlert previous=new OverdueAlert("L","C",OverdueAlert.AlertType.DAY_4_EMAIL_REMINDER,"x@y",OverdueAlert.DeliveryStatus.FAILED,java.time.Instant.now(),"offline");
        when(repo.findByLoanIdAndType("L",OverdueAlert.AlertType.DAY_4_EMAIL_REMINDER)).thenReturn(java.util.Optional.of(previous));
        when(repo.save(previous)).thenReturn(previous);
        doThrow(new IllegalStateException("offline")).when(sender).send(any(org.springframework.mail.SimpleMailMessage.class));
        EmailAlertService service=new EmailAlertService(provider,repo); ReflectionTestUtils.setField(service,"from","noreply@example.com");
        assertEquals(OverdueAlert.DeliveryStatus.FAILED,service.deliver("L","C","Borrower","b@example.com","reminder").getStatus());
        verify(sender).send(any(org.springframework.mail.SimpleMailMessage.class)); verify(repo).save(previous);
    }
    @Test void missingConfigurationIsQueuedNotReportedSent() {
        OverdueAlertRepository repo=mock(OverdueAlertRepository.class); when(repo.findByLoanIdAndType(anyString(),any())).thenReturn(java.util.Optional.empty());
        when(repo.save(any())).thenAnswer(i->i.getArgument(0));
        EmailAlertService service=new EmailAlertService(mock(ObjectProvider.class),repo);
        assertEquals(OverdueAlert.DeliveryStatus.QUEUED,service.deliver("L","C","Borrower","b@example.com","reminder").getStatus());
    }
}
