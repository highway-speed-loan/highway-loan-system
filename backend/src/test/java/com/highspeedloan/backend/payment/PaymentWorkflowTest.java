package com.highspeedloan.backend.payment;

import com.highspeedloan.backend.auth.repository.UserRepository;
import com.highspeedloan.backend.common.security.JwtService;
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;
import org.springframework.test.context.transaction.TestTransaction;
import java.math.BigDecimal;
import java.time.LocalDate;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@Transactional
@RecordApplicationEvents
class PaymentWorkflowTest {
    @Autowired WebApplicationContext context;
    @Autowired JdbcClient jdbc;
    @Autowired Ledger ledger;
    @Autowired UserRepository users;
    @Autowired JwtService jwt;
    @Autowired ApplicationEvents events;
    MockMvc mvc;

    @BeforeEach void setup() {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        jdbc.sql("""
                insert into users(full_name,email,password_hash,role)
                values ('Test Collector','payment-test@example.org','unused','STAFF')
                """).update();
        jdbc.sql("""
                insert into customers(id,full_name,nic,mobile,street,city,branch,registered_date,created_at,updated_at)
                values ('CUS-T','Test Borrower','TESTPAY123','0123','A','B','C',current_date,now(),now())
                """).update();
        jdbc.sql("""
                insert into loan_requests(id,customer_id,principal,term_months,monthly_rate,status,submitted_by,submitted_at)
                values ('REQ-T','CUS-T',20,1,0,'DISBURSED','owner',now())
                """).update();
        jdbc.sql("""
                insert into loans values ('LN-T','REQ-T','CUS-T',20,1,0,20,20,'OVERDUE',current_date-5,'owner',now())
                """).update();
        jdbc.sql("""
                insert into installment_schedules values ('LN-T',1,current_date-4,10,0),('LN-T',2,current_date+2,10,0)
                """).update();
    }

    private org.springframework.test.web.servlet.ResultActions pay(String amount, String key) throws Exception {
        return mvc.perform(post("/api/admin/payments").header("Idempotency-Key", key)
                .contentType("application/json")
                .content("""
                        {"loanId":"LN-T","amount":%s,"method":"Cash"}
                        """.formatted(amount)));
    }

    private String statusOfLoan() {
        return jdbc.sql("select status from loans where id='LN-T'").query(String.class).single();
    }

    @WithMockUser(username = "payment-test@example.org", roles = "STAFF")
    @Test void allocationAndSettlement() throws Exception {
        pay("5","a").andExpect(status().isCreated()).andExpect(jsonPath("$.remainingDays").value(2));
        assertEquals("OVERDUE", statusOfLoan());
        pay("7.25","b").andExpect(status().isCreated()).andExpect(jsonPath("$.remainingDays").value(1))
                .andExpect(jsonPath("$.balanceAfter").value(7.75));
        assertEquals("CURRENT", statusOfLoan());
        assertEquals(new BigDecimal("2.25"), jdbc.sql("""
                select paid_amount from installment_schedules where loan_id='LN-T' and installment_no=2
                """).query(BigDecimal.class).single());
        pay("7.75","c").andExpect(status().isCreated()).andExpect(jsonPath("$.remainingDays").value(0));
        assertEquals("SETTLED", statusOfLoan());
        pay("7.75","c").andExpect(status().isOk());
        pay("1","d").andExpect(status().isConflict());
    }

    @WithMockUser(username = "payment-test@example.org", roles = "STAFF")
    @Test void retriesLedgerAndAudit() throws Exception {
        pay("12.25","same").andExpect(status().isCreated());
        var entry = ledger.list("LN-T", null, null).getFirst();
        pay("12.25","same").andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentId").value(entry.paymentId()));
        pay("2","same").andExpect(status().isConflict());
        mvc.perform(get("/api/admin/payments").param("search","test borrower").param("method","Cash")
                        .param("date",LocalDate.now(Ledger.COLOMBO).toString()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.count").value(1))
                .andExpect(jsonPath("$.cashTotal").value(12.25));
        String path = "/api/admin/receipts/" + entry.receiptId();
        mvc.perform(get(path)).andExpect(status().isOk()).andExpect(jsonPath("$.reprintCount").value(0));
        for (int i = 1; i <= 2; i++) {
            mvc.perform(post(path + "/reprint")).andExpect(status().isOk())
                    .andExpect(jsonPath("$.label").value("REPRINT · COPY " + i))
                    .andExpect(jsonPath("$.receiptId").value(entry.receiptId()));
        }
        assertEquals(2, jdbc.sql("""
                select count(*) from activity_logs a join users u on u.id=a.user_id
                where a.entity_id=? and a.action='RECEIPT_REPRINT' and u.email='payment-test@example.org'
                """).param(entry.receiptId()).query(Integer.class).single());
        assertNotNull(ledger.receipt(entry.receiptId()).lastReprintedAt());
        assertEquals(1, events.stream(PaymentRecorded.class).count());
        var event = events.stream(PaymentRecorded.class).findFirst().orElseThrow();
        assertEquals(entry.paymentId(), event.paymentId());
        assertEquals(entry.receiptId(), event.receiptId());
        assertEquals("CURRENT", event.loanStatus());
        assertEquals(0, entry.balanceAfter().compareTo(event.balanceAfter()));
        assertEquals(1, ledger.recent("CUS-T",5).size());
        assertEquals(new BigDecimal("7.75"), jdbc.sql("select outstanding from loans where id='LN-T'")
                .query(BigDecimal.class).single());
    }

    @WithMockUser(username = "payment-test@example.org", roles = "STAFF")
    @Test void guards() throws Exception {
        for (String amount : new String[]{"0","-1","1.234","21"}) {
            pay(amount,"bad").andExpect(status().isBadRequest());
        }
        assertTrue(ledger.recent("CUS-T",5).isEmpty());
        mvc.perform(get("/api/admin/receipts/missing")).andExpect(status().isNotFound());
        mvc.perform(get("/api/admin/receipts").with(user("owner").roles("OWNER"))).andExpect(status().isOk());
        mvc.perform(post("/api/admin/receipts/missing/reprint")
                .with(user("recovery").roles("DEBT_RECOVERY_OFFICER"))).andExpect(status().isForbidden());
    }

    @Test void swaggerAndBearerAuthentication() throws Exception {
        mvc.perform(get("/v3/api-docs")).andExpect(status().isOk())
                .andExpect(jsonPath("$.components.securitySchemes.bearerAuth.scheme").value("bearer"))
                .andExpect(jsonPath("$.paths['/api/admin/payments'].post.security[0].bearerAuth").isArray())
                .andExpect(jsonPath("$.paths['/api/admin/receipts'].get.security[0].bearerAuth").isArray());
        mvc.perform(get("/api/admin/payments")).andExpect(status().isUnauthorized());
        var token = jwt.generateToken(users.findByEmail("payment-test@example.org").orElseThrow());
        mvc.perform(get("/api/admin/payments").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
    }

    @WithMockUser(username = "payment-test@example.org", roles = "STAFF")
    @Test void bankTransferFiltersAndReceipt() throws Exception {
        mvc.perform(post("/api/admin/payments").contentType("application/json")
                .content("""
                        {"loanId":"LN-T","amount":10,"method":"Bank transfer"}
                        """)).andExpect(status().isCreated());
        var entry = ledger.list("LN-T", null, null).getFirst();
        assertTrue(entry.paymentId().startsWith("PAY-"));
        assertTrue(entry.receiptId().startsWith("RCP-"));
        for (String reference : new String[]{entry.paymentId(), entry.receiptId(), "CUS-T", "LN-T"}) {
            mvc.perform(get("/api/admin/payments").param("search", reference).param("method", "Bank transfer"))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.count").value(1))
                    .andExpect(jsonPath("$.bankTransferTotal").value(10))
                    .andExpect(jsonPath("$.totalCollected").value(10))
                    .andExpect(jsonPath("$.cashTotal").value(0));
        }
        mvc.perform(get("/api/admin/receipts").param("search", entry.paymentId()))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].receiptId").value(entry.receiptId()))
                .andExpect(jsonPath("$[0].collectedBy").value("Test Collector"))
                .andExpect(jsonPath("$[0].customerName").value("Test Borrower"))
                .andExpect(jsonPath("$[0].paidAt").isNotEmpty());
        assertTrue(ledger.list("LN-T", null, "Cash").isEmpty());
    }

    @WithMockUser(username = "payment-test@example.org", roles = "STAFF")
    @Test void paymentAndReceiptParticipateInRollback() throws Exception {
        pay("10", "rollback").andExpect(status().isCreated());
        var entry = ledger.list("LN-T", null, null).getFirst();
        assertEquals("CURRENT", statusOfLoan());
        TestTransaction.flagForRollback();
        TestTransaction.end();
        assertEquals(0, jdbc.sql("select count(*) from payments where id=?")
                .param(entry.paymentId()).query(Integer.class).single());
        assertEquals(0, jdbc.sql("select count(*) from receipts where id=?")
                .param(entry.receiptId()).query(Integer.class).single());
    }

    @Test void recoveryRoleCannotUseAdminPaymentRoutes() throws Exception {
        var requests = java.util.List.of(
                get("/api/admin/payments"),
                post("/api/admin/payments").contentType("application/json")
                        .content("{\"loanId\":\"LN-T\",\"amount\":5,\"method\":\"Cash\"}"),
                get("/api/admin/receipts"), get("/api/admin/receipts/RCP-T"),
                post("/api/admin/receipts/RCP-T/reprint"));
        for (var request : requests) {
            mvc.perform(request.with(user("recovery").roles("DEBT_RECOVERY_OFFICER")))
                    .andExpect(status().isForbidden());
        }
    }

    @Test void failedReceiptInsertDoesNotLeaveAPayment(@Autowired PaymentService service) {
        // Shadow only this connection's receipt table to force failure after the loan and payment writes.
        jdbc.sql("""
                create temporary table receipts
                (like public.receipts including defaults, constraint reject_test_receipt check (false))
                on commit drop
                """).update();
        var input = new PaymentController.Input("LN-T", BigDecimal.TEN, "Cash");
        var failure = assertThrows(org.springframework.dao.DataIntegrityViolationException.class,
                () -> service.record(input, "receipt-failure", "payment-test@example.org"));
        assertTrue(failure.getMostSpecificCause().getMessage().contains("reject_test_receipt"));
        TestTransaction.flagForRollback();
        TestTransaction.end();
        assertTrue(ledger.list("LN-T", null, null).isEmpty());
        assertEquals(0, jdbc.sql("select count(*) from payments where loan_id='LN-T'")
                .query(Integer.class).single());
    }
}
