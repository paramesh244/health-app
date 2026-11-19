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
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * Base class for API integration tests: full app + MockMvc against a Testcontainers Postgres
 * (Flyway migrations and seed data included). Skipped, not failed, when Docker isn't running.
 * Login codes are fixed to {@value #OTP} so tests can sign in.
 */
@SpringBootTest(properties = {"app.otp.dev-code=" + IntegrationTest.OTP, "app.dev.auto-assign=false",
    "app.staff.bootstrap-username=" + IntegrationTest.ROOT, "app.staff.bootstrap-password=" + IntegrationTest.ROOT_PASSWORD,
    "app.reports.storage-dir=target/test-reports"})
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Testcontainers(disabledWithoutDocker = true)
public abstract class IntegrationTest {

    protected static final String OTP = "123456";
    /** The bootstrap SUPER_ADMIN (app.staff.bootstrap-*), created at startup. */
    protected static final String ROOT = "root", ROOT_PASSWORD = "Super-pass-2026";
    /** Password every test staff account ends up with after its first-login change. */
    protected static final String STAFF_PASSWORD = "Staff-pass-2026";
    private static final AtomicInteger USERNAMES = new AtomicInteger();
    private static String superAdminBearer, adminBearer;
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

    protected static String newUsername(String prefix) {
        return prefix + "." + (System.nanoTime() % 100_000) + "." + USERNAMES.incrementAndGet();
    }

    /** POST /api/staff/auth/login; returns the response for the caller to check. */
    protected ResultActions staffLogin(String username, String password) throws Exception {
        return mvc.perform(post("/api/staff/auth/login").contentType(MediaType.APPLICATION_JSON)
            .content("{\"username\":\"" + username + "\",\"password\":\"" + password + "\"}"));
    }

    protected String bearerOf(ResultActions session) throws Exception {
        return "Bearer " + JsonPath.read(session.andReturn().getResponse().getContentAsString(), "$.accessToken");
    }

    protected synchronized String superAdminBearer() throws Exception {
        if (superAdminBearer == null) superAdminBearer = bearerOf(staffLogin(ROOT, ROOT_PASSWORD).andExpect(status().isOk()));
        return superAdminBearer;
    }

    /** A plain ADMIN, created once per run by the super admin. */
    protected synchronized String adminBearer() throws Exception {
        if (adminBearer == null) adminBearer = newStaff("ADMIN");
        return adminBearer;
    }

    /** Creates an admin (or super admin) with a temporary password, logs in, changes it, and returns the full-access token. */
    protected String newStaff(String role) throws Exception {
        String username = newUsername(role.toLowerCase());
        mvc.perform(post("/api/admin/admins").header(HttpHeaders.AUTHORIZATION, superAdminBearer()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"" + username + "\",\"name\":\"Test " + role + "\",\"role\":\"" + role + "\",\"password\":\"Temp-pass-001\"}"))
            .andExpect(status().isCreated());
        return firstLogin(username, "Temp-pass-001");
    }

    /** Logs in with a temporary password and changes it to {@link #STAFF_PASSWORD}; returns the new token. */
    protected String firstLogin(String username, String temporaryPassword) throws Exception {
        String temp = bearerOf(staffLogin(username, temporaryPassword).andExpect(status().isOk()));
        return bearerOf(mvc.perform(post("/api/staff/me/password").header(HttpHeaders.AUTHORIZATION, temp).contentType(MediaType.APPLICATION_JSON)
                .content("{\"currentPassword\":\"" + temporaryPassword + "\",\"newPassword\":\"" + STAFF_PASSWORD + "\"}"))
            .andExpect(status().isOk()));
    }

    protected static String json(String key, String value) {
        return "{\"" + key + "\":\"" + value + "\"}";
    }
}
