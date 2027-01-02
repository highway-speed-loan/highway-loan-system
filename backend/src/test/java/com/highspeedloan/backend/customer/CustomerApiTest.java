package com.highspeedloan.backend.customer;

import org.junit.jupiter.api.*;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.*;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@Transactional
@WithMockUser(roles = "OWNER")
class CustomerApiTest {
    static final String ROOT = "/api/admin/customers";
    static final String BODY = """
            {"name":" Test Person ","nic":"123456789v","mobile":"+94 77 111 2222",
             "street":"Test Street","city":"Example","email":"test@example.org"}
            """;
    @Autowired WebApplicationContext context;
    MockMvc mvc;

    @BeforeEach void setup() {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }

    ResultActions register(String body) throws Exception {
        return mvc.perform(post(ROOT).contentType("application/json").content(body));
    }

    @Test @org.springframework.security.test.context.support.WithAnonymousUser
    void anonymousCannotList() throws Exception {
        mvc.perform(get(ROOT)).andExpect(status().is4xxClientError());
    }

    @Test @WithMockUser(roles = "DEBT_RECOVERY_OFFICER")
    void recoveryCannotBrowseOrUpload() throws Exception {
        mvc.perform(get(ROOT)).andExpect(status().isForbidden());
        mvc.perform(multipart(ROOT + "/CUS-001/photo").file("file", new byte[]{1}))
                .andExpect(status().isForbidden());
    }

    @Test @WithMockUser(roles = "STAFF")
    void staffCanRegisterButCannotEdit() throws Exception {
        register(BODY).andExpect(status().isCreated()).andExpect(jsonPath("$.name").value("Test Person"))
                .andExpect(jsonPath("$.nic").value("123456789V"))
                .andExpect(jsonPath("$.mobile").value("0771112222"));
        mvc.perform(put(ROOT + "/CUS-001").contentType("application/json").content(BODY))
                .andExpect(status().isForbidden());
    }

    @ParameterizedTest
    @ValueSource(strings = {"123456789v", "+94 77 111 2222", "Test Street", "Example", "Test Person"})
    void missingRequiredFields(String field) throws Exception {
        register(BODY.replace(field, "")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors").isNotEmpty());
    }

    @Test void malformedRequests() throws Exception {
        register("{").andExpect(status().isBadRequest());
        mvc.perform(multipart(ROOT + "/CUS-001/photo")).andExpect(status().isBadRequest());
    }

    @Test void invalidFormats() throws Exception {
        register(BODY.replace("123456789v", "123")).andExpect(status().isBadRequest());
        register(BODY.replace("@", "")).andExpect(status().isBadRequest());
        register(BODY.replace("77 111", "10")).andExpect(status().isBadRequest());
    }

    @Test void duplicateNic() throws Exception {
        register(BODY).andExpect(status().isCreated());
        register(BODY.replace("789v", "789V")).andExpect(status().isConflict());
    }

    @ParameterizedTest
    @ValueSource(strings = {"filter", "sort", "direction"})
    void rejectUnknownQueryOptions(String param) throws Exception {
        mvc.perform(get(ROOT).param(param, "invalid")).andExpect(status().isBadRequest());
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "/photo", "/eligibility"})
    void unknownCustomer(String path) throws Exception {
        mvc.perform(get(ROOT + "/CUS-missing" + path)).andExpect(status().isNotFound());
    }
}
