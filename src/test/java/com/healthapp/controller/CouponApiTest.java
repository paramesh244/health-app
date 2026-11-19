package com.healthapp.controller;

import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.healthapp.IntegrationTest;
import org.junit.jupiter.api.Test;

class CouponApiTest extends IntegrationTest {

    @Test
    void listsActiveCouponsInFrontendShape() throws Exception {
        mvc.perform(get("/api/coupons"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[*].code", contains("WELCOME10", "FAMILY20", "HEALTH500")))
            .andExpect(jsonPath("$[0].type").value("percent"))
            .andExpect(jsonPath("$[0].maxDiscount").value(300.0))
            .andExpect(jsonPath("$[2].maxDiscount").doesNotExist());
    }
}
