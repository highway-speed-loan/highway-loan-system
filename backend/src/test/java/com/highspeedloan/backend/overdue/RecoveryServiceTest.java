package com.highspeedloan.backend.overdue;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import com.highspeedloan.backend.overdue.entity.*;
import com.highspeedloan.backend.overdue.repository.*;
import com.highspeedloan.backend.overdue.service.*;
import java.time.LocalDate;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class RecoveryServiceTest {
    @Test void contactIsAppendedAndPromiseUpdatesCase() {
        RecoveryCaseRepository cases=mock(RecoveryCaseRepository.class);
        RecoveryContactRepository contacts=mock(RecoveryContactRepository.class);
        RecoveryCase c=new RecoveryCase("LN-1","CUS-1");
        when(cases.findByLoanId("LN-1")).thenReturn(Optional.of(c));
        when(contacts.save(any())).thenAnswer(inv->inv.getArgument(0));
        RecoveryService service=new RecoveryService(cases,contacts);
        RecoveryContact result=service.addContact("LN-1",RecoveryContact.Channel.PHONE_CALL,RecoveryContact.Outcome.PROMISE_TO_PAY,
                null,LocalDate.of(2027,1,3),"Call completed","officer-1");
        assertEquals(RecoveryContact.Outcome.PROMISE_TO_PAY,result.getOutcome());
        assertEquals(RecoveryCase.Status.PROMISE_TO_PAY,c.getStatus());
        assertEquals(LocalDate.of(2027,1,3),c.getNextFollowUpDate());
        verify(contacts).save(any(RecoveryContact.class));
    }

    @Test void missingCaseFailsInsteadOfCreatingOrDroppingContact() {
        RecoveryCaseRepository cases=mock(RecoveryCaseRepository.class);
        when(cases.findByLoanId("missing")).thenReturn(Optional.empty());
        RecoveryService service=new RecoveryService(cases,mock(RecoveryContactRepository.class));
        assertThrows(MissingOverdueRecordException.class,()->service.addContact("missing",RecoveryContact.Channel.EMAIL,
                RecoveryContact.Outcome.NO_ANSWER,null,null,"No answer","officer-1"));
    }
    @Test void statusCanBeUpdatedAndAssignedOfficerIsEnforced() {
        RecoveryCaseRepository cases=mock(RecoveryCaseRepository.class);
        RecoveryCase c=new RecoveryCase("LN-1","CUS-1"); c.setAssignedOfficerId("officer-1");
        when(cases.findByLoanId("LN-1")).thenReturn(Optional.of(c));
        RecoveryService service=new RecoveryService(cases,mock(RecoveryContactRepository.class));
        service.verifyAccess("LN-1","officer-1",false);
        assertThrows(org.springframework.security.access.AccessDeniedException.class,()->service.verifyAccess("LN-1","officer-2",false));
        service.update("LN-1",RecoveryCase.Status.RESOLVED,LocalDate.of(2027,1,5));
        assertEquals(RecoveryCase.Status.RESOLVED,c.getStatus());
    }
}
