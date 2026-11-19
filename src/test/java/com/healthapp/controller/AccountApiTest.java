package com.healthapp.controller;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import com.healthapp.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

class AccountApiTest extends IntegrationTest {

    private static MockHttpServletRequestBuilder putJson(String auth, String url, String body) {
        return put(url).header(HttpHeaders.AUTHORIZATION, auth).contentType(MediaType.APPLICATION_JSON).content(body);
    }

    private static String member(String name, int age, String gender, String relation) {
        return "{\"name\":\"" + name + "\",\"age\":" + age + ",\"gender\":\"" + gender + "\",\"relation\":\"" + relation + "\"}";
    }

    private static String address(String label, String pincode) {
        return "{\"label\":\"" + label + "\",\"line1\":\"Flat 12, Lake View\",\"line2\":\"\",\"city\":\"Wrong City\",\"pincode\":\"" + pincode + "\"}";
    }

    @Test
    void membersAreCreatedUpdatedListedAndDeleted() throws Exception {
        String auth = bearer();
        UUID mother = UUID.randomUUID();
        UUID self = UUID.randomUUID();

        mvc.perform(putJson(auth, "/api/me/patients/" + mother, member("Sunita Mehta", 61, "Female", "Mother")))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.id").value(mother.toString()));
        mvc.perform(putJson(auth, "/api/me/patients/" + self, member("Aarav Mehta", 32, "Male", "Self")))
            .andExpect(status().isCreated());
        mvc.perform(putJson(auth, "/api/me/patients/" + mother, member("Sunita Mehta", 62, "Female", "Mother")))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.age").value(62));

        // Self is listed first, then creation order
        mvc.perform(get("/api/me/patients").header(HttpHeaders.AUTHORIZATION, auth))
            .andExpect(jsonPath("$[*].name", contains("Aarav Mehta", "Sunita Mehta")));

        mvc.perform(delete("/api/me/patients/" + mother).header(HttpHeaders.AUTHORIZATION, auth)).andExpect(status().isNoContent());
        mvc.perform(get("/api/me/patients").header(HttpHeaders.AUTHORIZATION, auth)).andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void onlyOneSelfAndItCannotBeDeleted() throws Exception {
        String auth = bearer();
        UUID self = UUID.randomUUID();
        mvc.perform(putJson(auth, "/api/me/patients/" + self, member("Me", 30, "Other", "Self"))).andExpect(status().isCreated());
        mvc.perform(putJson(auth, "/api/me/patients/" + UUID.randomUUID(), member("Also me", 30, "Other", "Self")))
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.message").value("You already have a member saved as Self."));
        mvc.perform(delete("/api/me/patients/" + self).header(HttpHeaders.AUTHORIZATION, auth))
            .andExpect(status().isConflict());
    }

    @Test
    void validatesMembers() throws Exception {
        mvc.perform(putJson(bearer(), "/api/me/patients/" + UUID.randomUUID(), member("", 130, "Robot", "Cousin")))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.fieldErrors.name").value("Enter a name"))
            .andExpect(jsonPath("$.fieldErrors.age").value("Enter a valid age"))
            .andExpect(jsonPath("$.fieldErrors.gender").exists())
            .andExpect(jsonPath("$.fieldErrors.relation").exists());
        mvc.perform(putJson(bearer(), "/api/me/patients/not-a-uuid", member("A", 3, "Male", "Son"))).andExpect(status().isBadRequest());
    }

    @Test
    void usersCannotSeeOrTouchEachOthersData() throws Exception {
        String alice = bearer();
        String bob = bearer();
        UUID id = UUID.randomUUID();
        mvc.perform(putJson(alice, "/api/me/patients/" + id, member("Alice's dad", 70, "Male", "Father"))).andExpect(status().isCreated());

        mvc.perform(get("/api/me/patients").header(HttpHeaders.AUTHORIZATION, bob)).andExpect(jsonPath("$", hasSize(0)));
        mvc.perform(putJson(bob, "/api/me/patients/" + id, member("Hijacked", 1, "Male", "Son"))).andExpect(status().isNotFound());
        mvc.perform(delete("/api/me/patients/" + id).header(HttpHeaders.AUTHORIZATION, bob)).andExpect(status().isNotFound());
        mvc.perform(get("/api/me/patients").header(HttpHeaders.AUTHORIZATION, alice))
            .andExpect(jsonPath("$[0].name").value("Alice's dad"));
        mvc.perform(get("/api/me/patients")).andExpect(status().isUnauthorized());
    }

    @Test
    void addressesNeedAServiceablePincodeAndTakeItsCity() throws Exception {
        String auth = bearer();
        UUID id = UUID.randomUUID();
        mvc.perform(putJson(auth, "/api/me/addresses/" + id, address("Home", "560087")))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.city").value("Bengaluru"))
            .andExpect(jsonPath("$.line2").doesNotExist());
        mvc.perform(putJson(auth, "/api/me/addresses/" + id, address("Work", "400050")))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.label").value("Work"))
            .andExpect(jsonPath("$.city").value("Mumbai"));
        mvc.perform(putJson(auth, "/api/me/addresses/" + UUID.randomUUID(), address("Other", "999999")))
            .andExpect(status().isUnprocessableContent())
            .andExpect(jsonPath("$.message").value("We don't serve 999999 yet. Try a nearby pincode."));

        mvc.perform(get("/api/me/addresses").header(HttpHeaders.AUTHORIZATION, auth)).andExpect(jsonPath("$", hasSize(1)));
        mvc.perform(delete("/api/me/addresses/" + id).header(HttpHeaders.AUTHORIZATION, auth)).andExpect(status().isNoContent());
        mvc.perform(delete("/api/me/addresses/" + id).header(HttpHeaders.AUTHORIZATION, auth)).andExpect(status().isNotFound());
    }
}
