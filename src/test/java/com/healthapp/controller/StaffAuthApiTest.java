package com.healthapp.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.healthapp.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

/** Username + password login for staff: lockout, forced password change, sessions, and the customer/staff boundary. */
class StaffAuthApiTest extends IntegrationTest {

    private ResultActions createAdmin(String username, String role, String password) throws Exception {
        return mvc.perform(post("/api/admin/admins").header(HttpHeaders.AUTHORIZATION, superAdminBearer()).contentType(MediaType.APPLICATION_JSON)
            .content("{\"username\":\"" + username + "\",\"name\":\"Asha Admin\",\"role\":\"" + role + "\",\"password\":\"" + password + "\"}"));
    }

    private ResultActions changePassword(String auth, String current, String next) throws Exception {
        return mvc.perform(post("/api/staff/me/password").header(HttpHeaders.AUTHORIZATION, auth).contentType(MediaType.APPLICATION_JSON)
            .content("{\"currentPassword\":\"" + current + "\",\"newPassword\":\"" + next + "\"}"));
    }

    @Test
    void bootstrapSuperAdminLogsInWithUsernameAndPassword() throws Exception {
        staffLogin("ROOT", ROOT_PASSWORD) // usernames are case-insensitive
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.accessToken").exists())
            .andExpect(jsonPath("$.refreshToken").exists())
            .andExpect(jsonPath("$.staff.username").value(ROOT))
            .andExpect(jsonPath("$.staff.role").value("SUPER_ADMIN"))
            .andExpect(jsonPath("$.staff.mustChangePassword").value(false))
            .andExpect(jsonPath("$.staff.passwordHash").doesNotExist());
        mvc.perform(get("/api/staff/me").header(HttpHeaders.AUTHORIZATION, superAdminBearer()))
            .andExpect(status().isOk()).andExpect(jsonPath("$.username").value(ROOT));
    }

    @Test
    void anEmailAddressWorksAsAUsername() throws Exception {
        String email = newUsername("mail") + "@Example.com";
        createAdmin(email, "ADMIN", "Temp-pass-001")
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.username").value(email.toLowerCase()));
        firstLogin(email.toUpperCase(), "Temp-pass-001");
        staffLogin(email, STAFF_PASSWORD).andExpect(status().isOk());

        createAdmin("not an email!", "ADMIN", "Temp-pass-001").andExpect(status().isBadRequest());
    }

    @Test
    void wrongPasswordsGiveOneMessageAndLockTheAccount() throws Exception {
        String username = newUsername("locky");
        createAdmin(username, "ADMIN", "Temp-pass-001").andExpect(status().isCreated());
        staffLogin("nobody-here", "Whatever-123")
            .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.message").value("Incorrect username or password."));
        for (int i = 0; i < 4; i++) {
            staffLogin(username, "Wrong-pass-" + i)
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.message").value("Incorrect username or password."));
        }
        staffLogin(username, "Wrong-pass-5").andExpect(status().isUnauthorized()); // 5th failure locks
        staffLogin(username, "Temp-pass-001")
            .andExpect(status().isTooManyRequests())
            .andExpect(jsonPath("$.code").value("ACCOUNT_LOCKED"))
            .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.startsWith("Too many wrong passwords. Try again in ")));
    }

    @Test
    void aTemporaryPasswordMustBeChangedBeforeAnythingElse() throws Exception {
        String username = newUsername("newbie");
        createAdmin(username, "ADMIN", "Temp-pass-001")
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.mustChangePassword").value(true));
        String json = staffLogin(username, "Temp-pass-001")
            .andExpect(status().isOk()).andExpect(jsonPath("$.staff.mustChangePassword").value(true))
            .andReturn().getResponse().getContentAsString();
        String temp = "Bearer " + JsonPath.read(json, "$.accessToken");
        String oldRefresh = JsonPath.read(json, "$.refreshToken");

        mvc.perform(get("/api/admin/bookings").header(HttpHeaders.AUTHORIZATION, temp)).andExpect(status().isForbidden());
        mvc.perform(get("/api/staff/me").header(HttpHeaders.AUTHORIZATION, temp)).andExpect(status().isOk());

        // policy and current-password checks
        changePassword(temp, "Temp-pass-001", "short1").andExpect(status().isUnprocessableContent());
        changePassword(temp, "Temp-pass-001", "onlyletterslong").andExpect(jsonPath("$.message").value("The password needs at least one letter and one digit."));
        changePassword(temp, "Temp-pass-001", username + "-2026").andExpect(jsonPath("$.message").value("The password must not contain the username."));
        changePassword(temp, "Temp-pass-001", "Temp-pass-001").andExpect(status().isUnprocessableContent());
        changePassword(temp, "Wrong-pass-001", STAFF_PASSWORD).andExpect(jsonPath("$.message").value("Your current password is wrong."));

        String full = bearerOf(changePassword(temp, "Temp-pass-001", STAFF_PASSWORD)
            .andExpect(status().isOk()).andExpect(jsonPath("$.staff.mustChangePassword").value(false)));
        mvc.perform(get("/api/admin/bookings").header(HttpHeaders.AUTHORIZATION, full)).andExpect(status().isOk());
        // the change ended the earlier session
        refresh(oldRefresh).andExpect(status().isUnauthorized());
        staffLogin(username, "Temp-pass-001").andExpect(status().isUnauthorized());
        staffLogin(username, STAFF_PASSWORD).andExpect(status().isOk());
    }

    @Test
    void staffAndCustomerSessionsDontMix() throws Exception {
        String staffJson = staffLogin(ROOT, ROOT_PASSWORD).andReturn().getResponse().getContentAsString();
        String staffRefresh = JsonPath.read(staffJson, "$.refreshToken");
        String customerJson = signIn(newPhone());
        String customerRefresh = JsonPath.read(customerJson, "$.refreshToken");

        // each refresh endpoint only takes its own kind of token
        mvc.perform(post("/api/auth/refresh").contentType(MediaType.APPLICATION_JSON).content(json("refreshToken", staffRefresh)))
            .andExpect(status().isUnauthorized());
        refresh(customerRefresh).andExpect(status().isUnauthorized());
        String rotated = JsonPath.read(refresh(staffRefresh).andExpect(status().isOk())
            .andExpect(jsonPath("$.staff.username").value(ROOT)).andReturn().getResponse().getContentAsString(), "$.refreshToken");
        refresh(staffRefresh).andExpect(status().isUnauthorized()); // reuse of a rotated token revokes everything
        refresh(rotated).andExpect(status().isUnauthorized());

        // customer tokens can't reach staff areas; staff tokens can't use customer endpoints
        String customer = "Bearer " + JsonPath.read(customerJson, "$.accessToken");
        mvc.perform(get("/api/admin/stats").header(HttpHeaders.AUTHORIZATION, customer)).andExpect(status().isForbidden());
        mvc.perform(get("/api/staff/me").header(HttpHeaders.AUTHORIZATION, customer)).andExpect(status().isForbidden());
        mvc.perform(get("/api/emedic/bookings").header(HttpHeaders.AUTHORIZATION, customer)).andExpect(status().isForbidden());
        mvc.perform(get("/api/me/bookings").header(HttpHeaders.AUTHORIZATION, superAdminBearer())).andExpect(status().isForbidden());
        mvc.perform(get("/api/me").header(HttpHeaders.AUTHORIZATION, adminBearer())).andExpect(status().isForbidden());
    }

    @Test
    void disabledAccountsCantLogInOrRefresh() throws Exception {
        String username = newUsername("leaver");
        String id = JsonPath.read(createAdmin(username, "ADMIN", "Temp-pass-001").andReturn().getResponse().getContentAsString(), "$.id");
        String refresh = JsonPath.read(staffLogin(username, "Temp-pass-001").andReturn().getResponse().getContentAsString(), "$.refreshToken");
        mvc.perform(put("/api/admin/admins/" + id).header(HttpHeaders.AUTHORIZATION, superAdminBearer()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Asha Admin\",\"role\":\"ADMIN\",\"active\":false}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.active").value(false));
        staffLogin(username, "Temp-pass-001").andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("ACCOUNT_DISABLED"));
        refresh(refresh).andExpect(status().isUnauthorized());
        staffLogin(username, "Wrong-pass-001").andExpect(status().isUnauthorized()); // no hint that the account exists
    }

    private ResultActions refresh(String token) throws Exception {
        return mvc.perform(post("/api/staff/auth/refresh").contentType(MediaType.APPLICATION_JSON).content(json("refreshToken", token)));
    }
}
