package com.allinone.api;

import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.jdbc.core.JdbcTemplate;
import com.allinone.api.jobs.JobService;
import java.sql.Timestamp;
import java.time.Instant;

@SpringBootTest(properties = {
        "spring.profiles.active=development",
        "spring.datasource.url=jdbc:h2:mem:allinone-test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1",
        "app.demo.enabled=true", "app.auth.ip-limit=1000", "app.workflow.code-secret=test-job-confirmation-secret"})
@AutoConfigureMockMvc
class ApiFlowIntegrationTest {
    @Autowired private MockMvc mvc;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private JobService jobs;

    @Test
    void demoAccountLogsInWithDemoPassword() throws Exception {
        mvc.perform(get("/api/auth/config"))
                .andExpect(jsonPath("$.demoLoginEnabled", is(true)))
                .andExpect(jsonPath("$.demoPhone", is("9000000000")));
        login("9000000000", "123456").andExpect(status().isOk());
    }

    @Test
    void demoPasswordDoesNotOpenOtherAccounts() throws Exception {
        register("9123456789").andExpect(status().isCreated());
        login("9123456789", "123456").andExpect(status().isUnauthorized());
    }

    @Test
    void signupStoresEmailAndLoginChecksTheStoredPassword() throws Exception {
        register("9567890123").andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.email", is("signup+9567890123@example.com")));
        login("9567890123", "correct-horse-1").andExpect(status().isOk());
        login("9567890123", "incorrect-password").andExpect(status().isUnauthorized());
    }

    @Test
    void signupRejectsDuplicateEmailRegardlessOfCase() throws Exception {
        register("9678901234", "duplicate@example.com").andExpect(status().isCreated());
        register("9789012345", "DUPLICATE@example.com").andExpect(status().isConflict());
    }

    @Test
    void repeatedFailuresLockTheAccount() throws Exception {
        register("9234567890").andExpect(status().isCreated());
        for (int i = 0; i < 5; i++) login("9234567890", "wrong-password").andExpect(status().isUnauthorized());
        login("9234567890", "correct-horse-1").andExpect(status().isUnauthorized());
    }

    @Test
    void duplicateAndShortPasswordRegistrationsAreRejected() throws Exception {
        register("9345678901").andExpect(status().isCreated());
        register("9345678901").andExpect(status().isConflict());
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(profile("9456789012", "123456")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void registrationJobTrackingAndPublicSearchWorkEndToEnd() throws Exception {
        MvcResult registered = register("9876543210").andExpect(status().isCreated()).andReturn();
        String accessToken = com.fasterxml.jackson.databind.json.JsonMapper.builder().build()
                .readTree(registered.getResponse().getContentAsString()).get("accessToken").asText();

        mvc.perform(get("/api/jobs/mine"))
                .andExpect(status().isForbidden());

        MvcResult created = mvc.perform(post("/api/jobs")
                        .header("Authorization", "Bearer " + accessToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Repair a leaking tap","details":"Replace the washer","workType":"Plumbing","workMode":"OFFLINE","location":"Madhapur","priceMode":"FIXED","amount":800,"dueDate":"2099-01-01","contactConsent":true}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status", is("OPEN")))
                .andExpect(jsonPath("$.mine", is(true)))
                .andReturn();
        long jobId = com.fasterxml.jackson.databind.json.JsonMapper.builder().build()
                .readTree(created.getResponse().getContentAsString()).get("id").asLong();

        mvc.perform(get("/api/jobs").param("q", "leaking tap").param("area", "Madhapur"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].title", is("Repair a leaking tap")));
        mvc.perform(get("/api/jobs/mine").header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id", is((int) jobId)));
        mvc.perform(patch("/api/jobs/{id}", jobId)
                        .header("Authorization", "Bearer " + accessToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Edited tap repair","details":"Updated details","location":"Kondapur","priceMode":"FIXED","amount":900,"dueDate":"2099-01-02"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title", is("Edited tap repair")));
        mvc.perform(patch("/api/jobs/{id}/status", jobId)
                        .header("Authorization", "Bearer " + accessToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"CLOSED"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("CLOSED")));
    }

    @Test
    void jobRequestsHideOwnerContactUntilAcceptanceAndRequireArrivalCode() throws Exception {
        String ownerToken = token(register("9812345670").andExpect(status().isCreated()).andReturn());
        String workerToken = token(register("9712345670").andExpect(status().isCreated()).andReturn());
        String strangerToken = token(register("9612345670").andExpect(status().isCreated()).andReturn());
        String ownerAuth = "Bearer " + ownerToken;
        String workerAuth = "Bearer " + workerToken;
        String strangerAuth = "Bearer " + strangerToken;

        MvcResult created = mvc.perform(post("/api/jobs").header("Authorization", ownerAuth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Workflow test task","details":"Test request lifecycle","workType":"Plumbing","workMode":"OFFLINE","location":"Madhapur","latitude":17.44,"longitude":78.39,"priceMode":"FIXED","amount":800,"dueDate":"2099-01-01","contactConsent":true}
                                """))
                .andExpect(status().isCreated()).andReturn();
        long jobId = com.fasterxml.jackson.databind.json.JsonMapper.builder().build()
                .readTree(created.getResponse().getContentAsString()).get("id").asLong();

        mvc.perform(get("/api/jobs").header("Authorization", ownerAuth).param("q", "Workflow test task"))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(0)));
        mvc.perform(get("/api/jobs").header("Authorization", workerAuth).param("q", "Workflow test task"))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].mine", is(false)))
                .andExpect(jsonPath("$[0].phone").doesNotExist())
                .andExpect(jsonPath("$[0].latitude").value(org.hamcrest.Matchers.nullValue()));
        mvc.perform(get("/api/jobs/mine").header("Authorization", ownerAuth))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].latitude", is(17.44)));
        mvc.perform(post("/api/jobs/{id}/contact", jobId).header("Authorization", workerAuth))
                .andExpect(status().isForbidden());

        MvcResult requested = mvc.perform(post("/api/jobs/{id}/requests", jobId).header("Authorization", workerAuth))
                .andExpect(status().isCreated()).andReturn();
        long applicationId = com.fasterxml.jackson.databind.json.JsonMapper.builder().build()
                .readTree(requested.getResponse().getContentAsString()).get("id").asLong();
        mvc.perform(post("/api/jobs/{id}/requests", jobId).header("Authorization", workerAuth))
                .andExpect(status().isConflict());
        mvc.perform(get("/api/jobs/{id}/requests", jobId).header("Authorization", ownerAuth))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].name", is("API Test")))
                .andExpect(jsonPath("$[0].phone").doesNotExist());
        mvc.perform(get("/api/jobs/{id}/requests/{applicationId}/messages", jobId, applicationId)
                        .header("Authorization", strangerAuth))
                .andExpect(status().isForbidden());

        mvc.perform(post("/api/jobs/{id}/requests/{applicationId}/messages", jobId, applicationId)
                        .header("Authorization", workerAuth).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"text\":\"I am ready to do this work.\"}"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/jobs/{id}/requests/{applicationId}/messages", jobId, applicationId)
                        .header("Authorization", ownerAuth))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].text", is("I am ready to do this work.")))
                .andExpect(jsonPath("$[0].mine", is(false)));

        mvc.perform(post("/api/jobs/{id}/requests/{applicationId}/accept", jobId, applicationId)
                        .header("Authorization", ownerAuth).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"durationMinutes\":30}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status", is("ASSIGNED")));
        mvc.perform(post("/api/jobs/{id}/requests/{applicationId}/amount", jobId, applicationId)
                        .header("Authorization", workerAuth).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"amount\":950}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.workerAmount", is(950)));
        mvc.perform(get("/api/jobs/{id}/requests", jobId).header("Authorization", ownerAuth))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].workerAmount", is(950.0)))
                .andExpect(jsonPath("$[0].amountConfirmed", is(false)));
        mvc.perform(patch("/api/jobs/{id}/requests/{applicationId}/amount", jobId, applicationId)
                        .header("Authorization", ownerAuth))
                .andExpect(status().isOk()).andExpect(jsonPath("$.amount", is(950.0)))
                .andExpect(jsonPath("$.amountConfirmed", is(true)));
        mvc.perform(post("/api/jobs/{id}/contact", jobId).header("Authorization", strangerAuth))
                .andExpect(status().isForbidden());
        MvcResult workerRequests = mvc.perform(get("/api/jobs/requests").header("Authorization", workerAuth))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].ownerPhone", is("9812345670")))
                .andExpect(jsonPath("$[0].confirmationCode").isString())
                .andExpect(jsonPath("$[0].amount", is(950.0)))
                .andExpect(jsonPath("$[0].amountConfirmed", is(true)))
                .andExpect(jsonPath("$[0].latitude", is(17.44)))
                .andReturn();
        String code = com.fasterxml.jackson.databind.json.JsonMapper.builder().build()
                .readTree(workerRequests.getResponse().getContentAsString()).get(0).get("confirmationCode").asText();
        String wrongCode = code.equals("000000") ? "000001" : "000000";
        String storedCode = jdbc.queryForObject("SELECT arrival_code_encrypted FROM aio_work_listing WHERE id = ?",
                String.class, jobId);
        org.junit.jupiter.api.Assertions.assertNotEquals(code, storedCode);
        mvc.perform(post("/api/jobs/{id}/contact", jobId).header("Authorization", workerAuth))
                .andExpect(status().isOk()).andExpect(jsonPath("$.phone", is("9812345670")));
        mvc.perform(post("/api/jobs/{id}/confirm-arrival", jobId).header("Authorization", ownerAuth)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"code\":\"%s\"}".formatted(wrongCode)))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/jobs/{id}/confirm-arrival", jobId).header("Authorization", ownerAuth)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"code\":\"%s\"}".formatted(code)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status", is("IN_PROGRESS")));
        mvc.perform(patch("/api/jobs/{id}", jobId).header("Authorization", ownerAuth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Too late to edit","details":"","location":"Madhapur","priceMode":"FIXED","amount":950,"dueDate":"2099-01-01"}
                                """))
                .andExpect(status().isConflict());

        jdbc.update("UPDATE aio_work_listing SET scheduled_end_at = ? WHERE id = ?",
                Timestamp.from(Instant.now().minusSeconds(1)), jobId);
        jobs.completeExpiredJobs();
        mvc.perform(get("/api/jobs/mine").header("Authorization", ownerAuth).param("q", "Workflow test task"))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].status", is("COMPLETED")));
        mvc.perform(get("/api/jobs/requests").header("Authorization", workerAuth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].confirmationCode").value(org.hamcrest.Matchers.nullValue()));
        jdbc.update("UPDATE aio_work_listing SET completed_at = ? WHERE id = ?",
                Timestamp.from(Instant.now().minusSeconds(3601)), jobId);
        mvc.perform(get("/api/jobs/{id}/requests/{applicationId}/messages", jobId, applicationId)
                        .header("Authorization", ownerAuth))
                .andExpect(status().isConflict());
        mvc.perform(post("/api/jobs/{id}/requests/{applicationId}/messages", jobId, applicationId)
                        .header("Authorization", workerAuth).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"text\":\"This should be blocked\"}"))
                .andExpect(status().isConflict());
    }

    private String token(MvcResult result) throws Exception {
        return com.fasterxml.jackson.databind.json.JsonMapper.builder().build()
                .readTree(result.getResponse().getContentAsString()).get("accessToken").asText();
    }

    private ResultActions register(String phone) throws Exception {
        return register(phone, "signup+%s@example.com".formatted(phone));
    }

    private ResultActions register(String phone, String email) throws Exception {
        return mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content(profile(phone, email, "correct-horse-1")));
    }

    private ResultActions login(String phone, String password) throws Exception {
        return mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"phone\":\"%s\",\"password\":\"%s\"}".formatted(phone, password)));
    }

    private static String profile(String phone, String password) {
        return profile(phone, "signup+%s@example.com".formatted(phone), password);
    }

    private static String profile(String phone, String email, String password) {
        return """
                {"phone":"%s","email":"%s","name":"API Test","area":"Madhapur","language":"English","workTypes":[],"password":"%s"}
                """.formatted(phone, email, password);
    }
}
