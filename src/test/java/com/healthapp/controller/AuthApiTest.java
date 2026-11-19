package com.healthapp.controller;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.healthapp.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

class AuthApiTest extends IntegrationTest {

    private MockHttpServletRequestBuilder postJson(String url, String body) {
        return post(url).contentType(MediaType.APPLICATION_JSON).content(body);
    }

    private String verifyBody(String phone, String code) {
        return "{\"phone\":\"" + phone + "\",\"code\":\"" + code + "\"}";
    }

    @Test
    void validatesPhoneAndCode() throws Exception {
        mvc.perform(postJson("/api/auth/otp", json("phone", "12345")))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.fieldErrors.phone").value("Enter a valid 10-digit mobile number"));
        mvc.perform(postJson("/api/auth/verify", verifyBody(newPhone(), "12")))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.fieldErrors.code").value("Enter the 6-digit code"));
    }

    @Test
    void firstLoginCreatesAccountAndReturnsTokens() throws Exception {
        String phone = newPhone();
        mvc.perform(postJson("/api/auth/otp", json("phone", phone)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.sent").value(true))
            .andExpect(jsonPath("$.devCode").value(OTP));

        String session = mvc.perform(postJson("/api/auth/verify", verifyBody(phone, OTP)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.accessToken").isString())
            .andExpect(jsonPath("$.refreshToken").isString())
            .andExpect(jsonPath("$.expiresIn").value(900))
            .andExpect(jsonPath("$.user.phone").value(phone))
            .andExpect(jsonPath("$.user.name").value(""))
            .andReturn().getResponse().getContentAsString();

        String token = JsonPath.read(session, "$.accessToken");
        mvc.perform(get("/api/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.phone").value(phone));

        // the code is single-use
        mvc.perform(postJson("/api/auth/verify", verifyBody(phone, OTP)))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.message").value("Request a login code first."));
    }

    @Test
    void enforcesResendCooldown() throws Exception {
        String phone = newPhone();
        mvc.perform(postJson("/api/auth/otp", json("phone", phone))).andExpect(status().isOk());
        mvc.perform(postJson("/api/auth/otp", json("phone", phone)))
            .andExpect(status().isTooManyRequests())
            .andExpect(jsonPath("$.message", containsString("seconds before requesting another code")));
    }

    @Test
    void wrongCodesCountDownThenLockTheChallenge() throws Exception {
        String phone = newPhone();
        mvc.perform(postJson("/api/auth/otp", json("phone", phone))).andExpect(status().isOk());
        for (int left = 4; left >= 1; left--) {
            mvc.perform(postJson("/api/auth/verify", verifyBody(phone, "000000")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Incorrect code. " + left + (left == 1 ? " attempt" : " attempts") + " left."));
        }
        mvc.perform(postJson("/api/auth/verify", verifyBody(phone, "000000"))).andExpect(status().isTooManyRequests());
        // even the right code is refused now
        mvc.perform(postJson("/api/auth/verify", verifyBody(phone, OTP)))
            .andExpect(status().isTooManyRequests())
            .andExpect(jsonPath("$.message").value("Too many incorrect attempts. Request a new code."));
    }

    @Test
    void protectedEndpointsNeedAValidToken() throws Exception {
        mvc.perform(get("/api/me"))
            .andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.message").value("Please log in to continue."));
        mvc.perform(get("/api/me").header(HttpHeaders.AUTHORIZATION, "Bearer not-a-jwt")).andExpect(status().isUnauthorized());
        // public endpoints stay public
        mvc.perform(get("/api/catalog/featured")).andExpect(status().isOk());
        // admin area needs a role a customer doesn't have
        mvc.perform(get("/api/admin/stats").header(HttpHeaders.AUTHORIZATION, bearer())).andExpect(status().isForbidden());
    }

    @Test
    void refreshRotatesAndDetectsReuse() throws Exception {
        String session = signIn(newPhone());
        String refresh1 = JsonPath.read(session, "$.refreshToken");

        String next = mvc.perform(postJson("/api/auth/refresh", json("refreshToken", refresh1)))
            .andExpect(status().isOk())
            .andReturn().getResponse().getContentAsString();
        String refresh2 = JsonPath.read(next, "$.refreshToken");

        // replaying the rotated token fails and revokes the whole session family
        mvc.perform(postJson("/api/auth/refresh", json("refreshToken", refresh1)))
            .andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.message").value("Your session has expired. Please log in again."));
        mvc.perform(postJson("/api/auth/refresh", json("refreshToken", refresh2))).andExpect(status().isUnauthorized());
    }

    @Test
    void logoutRevokesTheRefreshToken() throws Exception {
        String refresh = JsonPath.read(signIn(newPhone()), "$.refreshToken");
        mvc.perform(postJson("/api/auth/logout", json("refreshToken", refresh))).andExpect(status().isNoContent());
        mvc.perform(postJson("/api/auth/refresh", json("refreshToken", refresh))).andExpect(status().isUnauthorized());
    }

    @Test
    void updatesProfile() throws Exception {
        String auth = bearer();
        mvc.perform(patch("/api/me").header(HttpHeaders.AUTHORIZATION, auth).contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\" Aarav Mehta \",\"email\":\"Aarav@Example.com\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.name").value("Aarav Mehta"))
            .andExpect(jsonPath("$.email").value("aarav@example.com"));
        // blank email clears it; omitted name stays
        mvc.perform(patch("/api/me").header(HttpHeaders.AUTHORIZATION, auth).contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"\"}"))
            .andExpect(jsonPath("$.name").value("Aarav Mehta"))
            .andExpect(jsonPath("$.email").doesNotExist());
        mvc.perform(patch("/api/me").header(HttpHeaders.AUTHORIZATION, auth).contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"nope\"}"))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.fieldErrors.email").value("Enter a valid email address"));
    }
}
