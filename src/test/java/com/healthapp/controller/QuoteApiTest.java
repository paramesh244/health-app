package com.healthapp.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.healthapp.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

class QuoteApiTest extends IntegrationTest {

    private ResultActions quote(String body) throws Exception {
        return mvc.perform(post("/api/quote").contentType(MediaType.APPLICATION_JSON).content(body));
    }

    @Test
    void pricesWithServerPricesAndAppliesCoupon() throws Exception {
        // Full Body Essential 1599 (MRP 5998) for 2 people + Lipid Profile 499 (MRP 713) for 1, with FAMILY20
        quote("""
            {"lines":[{"itemId":"p-full-body-essential","qty":2},{"itemId":"t-lipid-profile","qty":1}],
             "couponCode":"family20","mode":"home"}""")
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.price").value(3697.0))
            .andExpect(jsonPath("$.mrp").value(12709.0))
            .andExpect(jsonPath("$.discount").value(9012.0))
            .andExpect(jsonPath("$.coupon").value(739.0))
            .andExpect(jsonPath("$.couponCode").value("FAMILY20"))
            .andExpect(jsonPath("$.collectionFee").value(0.0))
            .andExpect(jsonPath("$.total").value(2958.0))
            .andExpect(jsonPath("$.couponResult.ok").value(true))
            .andExpect(jsonPath("$.couponResult.message").value("FAMILY20 applied — you save ₹739"));
    }

    @Test
    void smallHomeOrderPaysCollectionFee() throws Exception {
        quote("{\"lines\":[{\"itemId\":\"t-complete-blood-count-cbc\",\"qty\":1}],\"mode\":\"home\"}")
            .andExpect(jsonPath("$.collectionFee").value(99.0))
            .andExpect(jsonPath("$.total").value(448.0))
            .andExpect(jsonPath("$.couponCode").doesNotExist());
    }

    @Test
    void rejectsUnknownItemsAndBadInput() throws Exception {
        quote("{\"lines\":[{\"itemId\":\"t-retired-test\",\"qty\":1}],\"mode\":\"home\"}")
            .andExpect(status().isUnprocessableContent())
            .andExpect(jsonPath("$.message").value("One of the tests in your cart is no longer available. Please remove it."));
        quote("{\"lines\":[],\"mode\":\"home\"}")
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.fieldErrors.lines").value("Add at least one test"));
        quote("{\"lines\":[{\"itemId\":\"t-lipid-profile\",\"qty\":1}],\"mode\":\"drone\"}").andExpect(status().isBadRequest());
    }
}
