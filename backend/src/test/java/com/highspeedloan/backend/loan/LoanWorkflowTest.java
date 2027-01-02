package com.highspeedloan.backend.loan;

import java.math.BigDecimal;
import java.util.Optional;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@Transactional
class LoanWorkflowTest {
    @MockitoBean LoanCustomerLookup lookup;
    @Autowired Origination origination;
    @Autowired Decisions decisions;
    @Autowired Disbursement disbursement;
    @Autowired ApprovalQueries approvals;
    @Autowired LoanDetails details;
    @Autowired LoanRegister register;
    @Autowired LoanStore store;
    @Autowired WebApplicationContext context;
    MockMvc mvc;
    final String customer = "CUS-999888777";

    @BeforeEach void setup() {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        when(lookup.find(customer)).thenReturn(Optional.of(
                new LoanCustomerLookup.Borrower(customer, "Test", "Test NIC")));
    }

    String submit() {
        return origination.submit(new LoanInputs.Submit(customer, new BigDecimal("12000"), 2),
                "staff").id();
    }

    @Test void issueOnce() {
        int before = approvals.pending().pendingCount();
        var id = submit();
        assertEquals(before + 1, approvals.pending().pendingCount());
        assertTrue(approvals.review(id).eligible());
        decisions.approve(id, "owner");
        assertEquals(0, store.active(customer, false));
        var loan = disbursement.issue(id, "owner");
        store.entityManager().flush();
        store.entityManager().clear();
        var detail = details.get(loan.id());
        assertEquals(loan.startDate().plusDays(1), detail.schedule().getFirst().dueDate());
        assertEquals(loan.startDate().plusMonths(2), detail.schedule().getLast().dueDate());
        assertEquals(new BigDecimal("14400.00"),
                register.list(customer, "Current", 2, "asc").totalOutstanding());
        assertEquals(0, detail.paymentSummary().totalPaid().signum());
        assertThrows(IllegalStateException.class, () -> disbursement.issue(id, "owner"));
    }

    @Test void recheckAtDisbursement() {
        var ids = java.util.List.of(submit(), submit(), submit());
        ids.forEach(id -> decisions.approve(id, "owner"));
        disbursement.issue(ids.get(0), "owner");
        disbursement.issue(ids.get(1), "owner");
        assertFalse(approvals.review(ids.get(2)).eligible());
        assertThrows(IllegalStateException.class, () -> disbursement.issue(ids.get(2), "owner"));
    }

    @Test @WithMockUser(roles="STAFF")
    void staffCannotApprove() throws Exception {
        mvc.perform(post("/api/admin/approvals/REQ-0001/approve").with(csrf()))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/admin/loans/preview").with(csrf()).contentType("application/json")
                .content("{\"principal\":1000,\"termMonths\":6}")).andExpect(status().isBadRequest());
    }

    @Test @WithMockUser(roles="OWNER")
    void correctionAudit() throws Exception {
        String path = "/api/admin/approvals/" + submit() + "/return";
        mvc.perform(post(path).with(csrf()).contentType("application/json")
                .content("{\"reason\":\"   \"}")).andExpect(status().isBadRequest());
        mvc.perform(post(path).with(csrf()).contentType("application/json")
                .content("{\"reason\":\"Check NIC\"}")).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RETURNED"))
                .andExpect(jsonPath("$.reason").value("Check NIC"));
    }
}
