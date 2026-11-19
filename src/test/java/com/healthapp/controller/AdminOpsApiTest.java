package com.healthapp.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.List;

import com.healthapp.support.ReportFixtures;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** ADMIN day-to-day: coupons, slots, bookings (search, assign, cancel, mark paid), customers and the dashboard. */
class AdminOpsApiTest extends ReportFixtures {

    private ResultActions send(MockHttpServletRequestBuilder req, String body) throws Exception {
        return mvc.perform(req.header(HttpHeaders.AUTHORIZATION, adminBearer()).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions getAs(String url) throws Exception {
        return mvc.perform(get(url).header(HttpHeaders.AUTHORIZATION, adminBearer()));
    }

    private String body(ResultActions r) throws Exception {
        return r.andReturn().getResponse().getContentAsString();
    }

    /** A Bengaluru eMedic (with login) created by the admin; returns their id. */
    private String newEmedic(String city) throws Exception {
        String json = body(send(post("/api/admin/emedics"), """
            {"name":"Nikhil Das","phone":"+91 90000 12345","city":"%s","username":"%s","password":"Temp-pass-001"}"""
            .formatted(city, newUsername("emedic"))).andExpect(status().isCreated()));
        return JsonPath.read(json, "$.id");
    }

    @Test
    void couponsAreLiveForCustomersAndCanBeRetired() throws Exception {
        String code = "TEST" + (System.nanoTime() % 100000);
        String coupon = """
            {"code":"%s","title":"Test 15%% off","description":"For testing","type":"percent","value":15,"maxDiscount":300,
             "minOrder":500,"sortOrder":9,"active":true}""".formatted(code);
        send(post("/api/admin/coupons"), coupon).andExpect(status().isCreated()).andExpect(jsonPath("$.timesUsed").value(0));
        try {
            mvc.perform(get("/api/coupons")).andExpect(jsonPath("$[?(@.code == '" + code + "')].value").value(org.hamcrest.Matchers.contains(15.0)));
            send(post("/api/admin/coupons"), coupon).andExpect(status().isConflict());
            send(post("/api/admin/coupons"), coupon.replace(code, code + "X").replace("\"value\":15", "\"value\":150"))
                .andExpect(status().isUnprocessableContent());
        } finally {
            // other tests expect only the seed coupons to be active
            send(put("/api/admin/coupons/" + code), coupon.replace("\"active\":true", "\"active\":false")).andExpect(status().isOk());
        }
        mvc.perform(get("/api/coupons")).andExpect(jsonPath("$[?(@.code == '" + code + "')]").isEmpty());
        getAs("/api/admin/coupons").andExpect(jsonPath("$[?(@.code == '" + code + "')].active").value(org.hamcrest.Matchers.contains(false)));
    }

    @Test
    void slotTemplatesBlackoutsAndUsage() throws Exception {
        String id = "home-2130-t" + (System.nanoTime() % 10000);
        String template = """
            {"id":"%s","mode":"home","city":"bengaluru","weekdays":127,"start":"21:30","end":"22:00","capacity":2,"active":true}""".formatted(id);
        send(post("/api/admin/slots/templates"), template).andExpect(status().isCreated()).andExpect(jsonPath("$.start").value("21:30"));
        String slots = body(mvc.perform(get("/api/slots?mode=home&city=bengaluru&days=10")));
        assertThat(JsonPath.<List<String>>read(slots, "$[9].slots[*].id")).anyMatch(s -> s.endsWith("_" + id));
        send(put("/api/admin/slots/templates/" + id), template.replace("\"active\":true", "\"active\":false")).andExpect(status().isOk());
        slots = body(mvc.perform(get("/api/slots?mode=home&city=bengaluru&days=10")));
        assertThat(JsonPath.<List<String>>read(slots, "$[9].slots[*].id")).noneMatch(s -> s.endsWith("_" + id));
        send(post("/api/admin/slots/templates"), template.replace(id, id + "x").replace("22:00", "21:00")).andExpect(status().isUnprocessableContent());

        // a blackout day offers no home slots; removing it brings them back
        String day = JsonPath.read(slots, "$[9].date");
        String blackout = JsonPath.read(body(send(post("/api/admin/slots/blackouts"),
            "{\"date\":\"" + day + "\",\"mode\":\"home\",\"city\":\"bengaluru\",\"reason\":\"Lab maintenance\"}").andExpect(status().isCreated())), "$.id");
        mvc.perform(get("/api/slots?mode=home&city=bengaluru&days=10")).andExpect(jsonPath("$[9].slots.length()").value(0));
        mvc.perform(get("/api/slots?mode=home&city=mumbai&days=10")).andExpect(jsonPath("$[9].slots.length()").value(org.hamcrest.Matchers.greaterThan(0)));
        mvc.perform(delete("/api/admin/slots/blackouts/" + blackout).header(HttpHeaders.AUTHORIZATION, adminBearer())).andExpect(status().isNoContent());
        mvc.perform(get("/api/slots?mode=home&city=bengaluru&days=10")).andExpect(jsonPath("$[9].slots.length()").value(org.hamcrest.Matchers.greaterThan(0)));

        // usage counts the places taken
        Customer c = customerWithBooking(7, 1);
        String slotDate = JsonPath.read(body(mvc.perform(get("/api/me/bookings/" + c.booking()).header(HttpHeaders.AUTHORIZATION, c.auth()))), "$.slot.date");
        String usage = body(getAs("/api/admin/slots/usage?date=" + slotDate).andExpect(status().isOk()));
        assertThat(JsonPath.<List<Integer>>read(usage, "$[*].booked").stream().mapToInt(Integer::intValue).sum()).isPositive();
        assertThat(JsonPath.<List<String>>read(usage, "$[*].key")).contains("express");
    }

    @Test
    void findAssignCancelAndMarkPaid() throws Exception {
        Customer c = customerWithBooking(7, 3);
        String phone = JsonPath.read(body(mvc.perform(get("/api/me").header(HttpHeaders.AUTHORIZATION, c.auth()))), "$.phone");

        // search by code, by phone, by status
        getAs("/api/admin/bookings?q=" + c.booking().toLowerCase())
            .andExpect(jsonPath("$.total").value(1))
            .andExpect(jsonPath("$.items[0].customer.phone").value(phone))
            .andExpect(jsonPath("$.items[0].people").value(2))
            .andExpect(jsonPath("$.items[0].status").value("booked"));
        getAs("/api/admin/bookings?q=" + phone).andExpect(jsonPath("$.items[*].code").value(org.hamcrest.Matchers.hasItem(c.booking())));
        getAs("/api/admin/bookings?status=active&size=100").andExpect(jsonPath("$.items[*].code").value(org.hamcrest.Matchers.hasItem(c.booking())));
        getAs("/api/admin/bookings?status=cancelled&q=" + c.booking()).andExpect(jsonPath("$.total").value(0));

        // assign: needs a local, active eMedic
        String mumbai = newEmedic("mumbai");
        send(post("/api/admin/bookings/" + c.booking() + "/assign"), "{\"emedicId\":\"" + mumbai + "\"}")
            .andExpect(status().isUnprocessableContent()).andExpect(jsonPath("$.message").value("Nikhil Das doesn't work in bengaluru."));
        send(post("/api/admin/bookings/" + c.booking() + "/assign"), "{}").andExpect(status().isUnprocessableContent());
        String local = newEmedic("bengaluru");
        send(post("/api/admin/bookings/" + c.booking() + "/assign"), "{\"emedicId\":\"" + local + "\"}")
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.booking.status").value("assigned"))
            .andExpect(jsonPath("$.booking.emedic.name").value("Nikhil Das"))
            .andExpect(jsonPath("$.customer.phone").value(phone));
        getAs("/api/admin/bookings?emedicId=" + local).andExpect(jsonPath("$.items[0].code").value(c.booking()));

        // cancel frees the place; the customer sees why
        String slotId = JsonPath.read(body(mvc.perform(get("/api/me/bookings/" + c.booking()).header(HttpHeaders.AUTHORIZATION, c.auth()))), "$.slot.id");
        int before = booked(slotId);
        send(post("/api/admin/bookings/" + c.booking() + "/cancel"), "{\"reason\":\"No eMedic available that morning\"}")
            .andExpect(status().isOk()).andExpect(jsonPath("$.booking.status").value("cancelled"));
        assertThat(booked(slotId)).isEqualTo(before - 1);
        mvc.perform(get("/api/me/bookings/" + c.booking()).header(HttpHeaders.AUTHORIZATION, c.auth()))
            .andExpect(jsonPath("$.cancelReason").value("No eMedic available that morning"))
            .andExpect(jsonPath("$.timeline[?(@.status == 'cancelled')].note")
                .value(org.hamcrest.Matchers.contains("Cancelled by our team: No eMedic available that morning · Refund in 5–7 days")));
        send(post("/api/admin/bookings/" + c.booking() + "/cancel"), "{\"reason\":\"again\"}").andExpect(status().isConflict());

        // a lab visit paid in cash: assigned to the centre, then marked paid
        String labSlots = body(mvc.perform(get("/api/slots?mode=lab&city=bengaluru&days=8")));
        String labSlot = JsonPath.<List<String>>read(labSlots, "$[7].slots[*].id").get(4);
        String lab = JsonPath.read(body(mvc.perform(post("/api/me/bookings").header(HttpHeaders.AUTHORIZATION, c.auth())
            .contentType(MediaType.APPLICATION_JSON).content("""
                {"mode":"lab","slotId":"%s","centreId":"c-1","lines":[{"itemId":"t-lipid-profile","patientIds":["%s"]}],"paymentMethod":"cash"}"""
                .formatted(labSlot, c.self()))).andExpect(status().isCreated())), "$.id");
        send(post("/api/admin/bookings/" + lab + "/assign"), "{\"emedicId\":\"" + local + "\"}").andExpect(status().isUnprocessableContent());
        send(post("/api/admin/bookings/" + lab + "/assign"), "{}")
            .andExpect(jsonPath("$.booking.status").value("assigned")).andExpect(jsonPath("$.booking.emedic").doesNotExist());
        send(post("/api/admin/bookings/" + lab + "/paid"), "")
            .andExpect(jsonPath("$.booking.payment.paid").value(true))
            .andExpect(jsonPath("$.booking.timeline[-1].note").value("Payment received"));

        // every action is audited
        mvc.perform(get("/api/admin/audit?entity=booking&entityId=" + c.booking()).header(HttpHeaders.AUTHORIZATION, superAdminBearer()))
            .andExpect(jsonPath("$.items[*].action").value(org.hamcrest.Matchers.contains("booking.cancel", "booking.assign")));
    }

    @Test
    void customersAndDashboard() throws Exception {
        Customer c = customerWithBooking(8, 2);
        String me = body(mvc.perform(get("/api/me").header(HttpHeaders.AUTHORIZATION, c.auth())));
        String phone = JsonPath.read(me, "$.phone"), id = JsonPath.read(me, "$.id");
        getAs("/api/admin/customers?q=" + phone).andExpect(jsonPath("$.total").value(1)).andExpect(jsonPath("$.items[0].customer.id").value(id));
        getAs("/api/admin/customers/" + id)
            .andExpect(jsonPath("$.patients.length()").value(2))
            .andExpect(jsonPath("$.addresses.length()").value(1))
            .andExpect(jsonPath("$.bookings[0].id").value(c.booking()));

        String stats = body(getAs("/api/admin/stats?days=7").andExpect(status().isOk()));
        assertThat(JsonPath.<String>read(stats, "$.today")).isEqualTo(JsonPath.read(stats, "$.byDay[6].date"));
        assertThat(JsonPath.<Integer>read(stats, "$.todayStats.booked")).isPositive();
        assertThat(JsonPath.<Integer>read(stats, "$.window.bookings")).isPositive();
        assertThat(JsonPath.<List<Object>>read(stats, "$.byDay")).hasSize(7);
        assertThat(JsonPath.<List<String>>read(stats, "$.topItems[*].itemId")).contains("p-full-body-essential");
        assertThat(JsonPath.<List<String>>read(stats, "$.active[*].status")).contains("booked");
        assertThat(LocalDate.parse(JsonPath.read(stats, "$.today"))).isNotNull();
    }

    private int booked(String slotId) {
        String[] parts = slotId.split("_", 2);
        List<Integer> n = jdbc.queryForList("select booked_count from slot_usage where slot_date = ?::date and slot_key = ?",
            Integer.class, parts[0], parts[1]);
        return n.isEmpty() ? 0 : n.get(0);
    }
}
