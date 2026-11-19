package com.healthapp;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.concurrent.atomic.AtomicInteger;

import com.jayway.jsonpath.JsonPath;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * Base class for API integration tests: full app + MockMvc against a Testcontainers Postgres
 * (Flyway migrations and seed data included). Skipped, not failed, when Docker isn't running.
 * Login codes are fixed to {@value #OTP} so tests can sign in.
 */
@SpringBootTest(properties = {"app.otp.dev-code=" + IntegrationTest.OTP, "app.dev.auto-assign=false",
    "app.admin.phones=" + IntegrationTest.ADMIN_PHONE, "app.reports.storage-dir=target/test-reports"})
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Testcontainers(disabledWithoutDocker = true)
public abstract class IntegrationTest {

    protected static final String OTP = "123456";
    /** Becomes ADMIN on sign-in (app.admin.phones). Test phones from {@link #newPhone()} start with 9, so never clash. */
    protected static final String ADMIN_PHONE = "8000000001";
    private static String adminBearer;
    private static final AtomicInteger PHONES = new AtomicInteger();

    @Autowired
    protected MockMvc mvc;

    /** A fresh, valid mobile number per call, so rate limits and accounts never collide between tests. */
    protected static String newPhone() {
        return String.format("9%09d", (System.nanoTime() / 1000 + PHONES.incrementAndGet()) % 1_000_000_000L);
    }

    /** Signs in a new user and returns the session JSON (accessToken, refreshToken, user). */
    protected String signIn(String phone) throws Exception {
        mvc.perform(post("/api/auth/otp").contentType(MediaType.APPLICATION_JSON).content(json("phone", phone)))
            .andExpect(status().isOk());
        MvcResult res = mvc.perform(post("/api/auth/verify").contentType(MediaType.APPLICATION_JSON)
                .content("{\"phone\":\"" + phone + "\",\"code\":\"" + OTP + "\"}"))
            .andExpect(status().isOk())
            .andReturn();
        return res.getResponse().getContentAsString();
    }

    /** "Bearer <accessToken>" for a newly signed-in user. */
    protected String bearer() throws Exception {
        return "Bearer " + JsonPath.read(signIn(newPhone()), "$.accessToken");
    }

    /** "Bearer <accessToken>" for the admin; signed in once per run (the OTP resend cooldown forbids repeats). */
    protected synchronized String adminBearer() throws Exception {
        if (adminBearer == null) adminBearer = "Bearer " + JsonPath.read(signIn(ADMIN_PHONE), "$.accessToken");
        return adminBearer;
    }

    protected static String json(String key, String value) {
        return "{\"" + key + "\":\"" + value + "\"}";
    }
}
