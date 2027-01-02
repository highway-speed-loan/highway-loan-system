package com.highspeedloan.backend.customer;

import com.highspeedloan.backend.loan.LoanCustomerLookup;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.file.Path;
import java.util.*;
import java.util.concurrent.*;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static com.highspeedloan.backend.customer.CustomerApiTest.*;

@SpringBootTest
@Transactional
@WithMockUser(roles = "OWNER")
class CustomerWorkflowTest {
    @TempDir static Path photos;

    @DynamicPropertySource
    static void configure(DynamicPropertyRegistry registry) {
        registry.add("customer.photo-dir", () -> photos.toString());
    }

    @Autowired WebApplicationContext context;
    @Autowired CustomerRegistration registration;
    @Autowired CustomerIds ids;
    @Autowired LoanCustomerLookup lookup;
    @Autowired CustomerRecords records;
    @Autowired JdbcClient jdbc;
    MockMvc mvc;
    String id;
    String url;

    @BeforeEach void setup() {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        id = create("Test Person", "123456789V");
        url = ROOT + "/" + id;
    }

    String create(String name, String nic) {
        return registration.register(new CustomerInput(name, nic, "0771112222", "", "Test Street",
                "Example", "Colombo")).id();
    }

    @Test void uniqueIdsAcrossThreads() throws Exception {
        assertTrue(id.matches("CUS-[0-9]{3,}"));
        try (var pool = Executors.newFixedThreadPool(3)) {
            var values = new HashSet<String>();
            var tasks = Collections.<Callable<String>>nCopies(12, ids::next);
            for (var result : pool.invokeAll(tasks)) assertTrue(values.add(result.get()));
        }
    }

    @Test void updateAndLoanAdapter() throws Exception {
        var date = records.require(id).registeredDate;
        mvc.perform(put(url).contentType("application/json").content(BODY.replace("Test Person", "Changed")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.id").value(id));
        assertEquals("Changed", lookup.find(id).orElseThrow().fullName());
        assertEquals(date, records.require(id).registeredDate);
        create("Second", "199912345678");
        mvc.perform(put(url).contentType("application/json").content(BODY.replace("123456789v", "199912345678")))
                .andExpect(status().isConflict());
    }

    void loan(String suffix, String state) {
        String ref = "T-" + suffix;
        jdbc.sql("""
                insert into loan_requests(id,customer_id,principal,term_months,monthly_rate,status,submitted_by,submitted_at)
                values (?, ?, 1000, 1, 0.1, 'DISBURSED', 'test', now())
                """).params(ref, id).update();
        jdbc.sql("""
                insert into loans(id,request_id,customer_id,principal,term_months,monthly_rate,total_repayable,
                    outstanding,status,start_date,disbursed_by,disbursed_at)
                values (?, ?, ?, 1000, 1, 0.1, 1100, ?, ?, current_date, 'test', now())
                """).params(ref, ref, id, state.equals("SETTLED") ? 0 : 1000, state).update();
    }

    void eligibility(int count) throws Exception {
        mvc.perform(get(url + "/eligibility")).andExpect(status().isOk())
                .andExpect(jsonPath("$.activeLoans").value(count))
                .andExpect(jsonPath("$.eligible").value(count < 2))
                .andExpect(jsonPath("$.remainingLoanSlots").value(2 - count));
    }

    @Test void loanSummaryAndEligibility() throws Exception {
        eligibility(0);
        loan("1", "SETTLED");
        eligibility(0);
        loan("2", "CURRENT");
        eligibility(1);
        loan("3", "OVERDUE");
        eligibility(2);
        mvc.perform(get(url)).andExpect(status().isOk()).andExpect(jsonPath("$.id").value(id))
                .andExpect(jsonPath("$.activeLoans").value(2))
                .andExpect(jsonPath("$.currentBalance").value("LKR 2,000"))
                .andExpect(jsonPath("$.latestLoan").value("T-3"))
                .andExpect(jsonPath("$.loans[2].status").value("Settled"))
                .andExpect(jsonPath("$.recentPayments").isEmpty());
        mvc.perform(get(ROOT).param("q", id).param("filter", "eligible"))
                .andExpect(jsonPath("$").isEmpty());
        mvc.perform(get(ROOT).param("q", id).param("filter", "active_loans"))
                .andExpect(jsonPath("$[0].activeLoans").value(2));
    }

    @Test void directory() throws Exception {
        for (String q : List.of("test pers", "123456789v", "077 111", id, "+94 77")) {
            mvc.perform(get(ROOT).param("q", q).param("filter", "eligible"))
                    .andExpect(status().isOk()).andExpect(jsonPath("$[0].location").value("Example"))
                    .andExpect(jsonPath("$[0].id").value(id));
        }
        String other = create("Test Alpha", "199912345678");
        mvc.perform(get(ROOT).param("q", "Test ").param("sort", "name"))
                .andExpect(jsonPath("$[0].id").value(other));
        mvc.perform(get(ROOT).param("q", "Test ").param("sort", "id").param("direction", "desc"))
                .andExpect(jsonPath("$[0].id").value(other));
        jdbc.sql("update customers set registered_date = date '2000-01-01' where id = ?").param(other).update();
        mvc.perform(get(ROOT).param("q", "Test").param("sort", "registeredDate"))
                .andExpect(jsonPath("$[0].id").value(other));
        mvc.perform(get(ROOT).param("q", "Test").param("sort", "name").param("direction", "desc"))
                .andExpect(jsonPath("$[0].id").value(id));
        mvc.perform(get(ROOT).param("sort", "registeredDate").param("q", "no-such-customer"))
                .andExpect(jsonPath("$").isEmpty());
    }

    @Test void paymentProvider() {
        CustomerPayments source = (key, limit) -> List.of(
                new CustomerPayments.Payment("01 JAN", "Collection", "TEST-R", "LKR 100"));
        var profile = new CustomerAccount(records, jdbc, Optional.of(source)).get(id);
        assertEquals("TEST-R", profile.recentPayments().getFirst().receiptId());
    }

    @Test void photoLifecycle() throws Exception {
        String photo = url + "/photo";
        mvc.perform(get(photo)).andExpect(status().isNotFound());
        for (String format : List.of("png", "jpeg")) {
            var buffer = new ByteArrayOutputStream();
            ImageIO.write(new BufferedImage(4, 4, BufferedImage.TYPE_INT_RGB), format, buffer);
            var data = buffer.toByteArray();
            var file = new MockMultipartFile("file", "../test", "image/" + format, data);
            mvc.perform(multipart(photo).file(file)).andExpect(status().isOk())
                    .andExpect(jsonPath("$.photoUrl").value(photo));
            mvc.perform(multipart(photo).file(new MockMultipartFile("file", "bad", "image/png", new byte[]{1})))
                    .andExpect(status().isBadRequest());
            mvc.perform(get(photo)).andExpect(status().isOk()).andExpect(content().bytes(data))
                    .andExpect(content().contentType("image/" + format));
        }
        mvc.perform(multipart(photo).file("file", new byte[5 * 1024 * 1024 + 1]))
                .andExpect(status().is(413));
    }
}
