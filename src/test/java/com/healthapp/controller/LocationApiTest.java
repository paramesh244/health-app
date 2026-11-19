package com.healthapp.controller;

import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.healthapp.IntegrationTest;
import org.junit.jupiter.api.Test;

class LocationApiTest extends IntegrationTest {

    @Test
    void listsCitiesAndCentres() throws Exception {
        mvc.perform(get("/api/cities"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(6)))
            .andExpect(jsonPath("$[0].slug").value("bengaluru"))
            .andExpect(jsonPath("$[0].pincodePrefixes[0]").value("560"));

        mvc.perform(get("/api/centres")).andExpect(jsonPath("$", hasSize(18)));
        mvc.perform(get("/api/centres").param("city", "pune"))
            .andExpect(jsonPath("$", hasSize(3)))
            .andExpect(jsonPath("$[*].city", everyItem(is("pune"))));
    }

    @Test
    void checksPincodeServiceability() throws Exception {
        mvc.perform(get("/api/serviceability").param("pincode", "560034"))
            .andExpect(jsonPath("$.serviceable").value(true))
            .andExpect(jsonPath("$.city.slug").value("bengaluru"))
            .andExpect(jsonPath("$.message").value("We deliver to 560034 · Bengaluru. Express collection available."));

        mvc.perform(get("/api/serviceability").param("pincode", "999999"))
            .andExpect(jsonPath("$.serviceable").value(false))
            .andExpect(jsonPath("$.city").doesNotExist())
            .andExpect(jsonPath("$.message").value("We don't serve 999999 yet. Try a nearby pincode."));

        mvc.perform(get("/api/serviceability").param("pincode", "12ab"))
            .andExpect(jsonPath("$.message").value("Enter a valid 6-digit pincode."));
    }
}
