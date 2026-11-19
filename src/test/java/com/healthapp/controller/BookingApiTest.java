package com.healthapp.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import com.healthapp.IntegrationTest;
import com.healthapp.service.BookingWorkflow;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.ResultActions;

class BookingApiTest extends IntegrationTest {

    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");

    @Autowired
    JdbcTemplate jdbc;

    @Autowired
    BookingWorkflow workflow;

    /** A signed-in customer with two family members and a Bengaluru address. */
    record Customer(String auth, UUID self, UUID mother, UUID address) {}

    private Customer customer() throws Exception {
        String auth = bearer();
        UUID self = UUID.randomUUID(), mother = UUID.randomUUID(), address = UUID.randomUUID();
        putJson(auth, "/api/me/patients/" + self, "{\"name\":\"Anil Shah\",\"age\":40,\"gender\":\"Male\",\"relation\":\"Self\"}");
        putJson(auth, "/api/me/patients/" + mother, "{\"name\":\"Kusum Shah\",\"age\":66,\"gender\":\"Female\",\"relation\":\"Mother\"}");
        putJson(auth, "/api/me/addresses/" + address, "{\"label\":\"Home\",\"line1\":\"12 MG Road\",\"pincode\":\"560001\"}");
        return new Customer(auth, self, mother, address);
    }

    private void putJson(String auth, String url, String body) throws Exception {
        mvc.perform(put(url).header(HttpHeaders.AUTHORIZATION, auth).contentType(MediaType.APPLICATION_JSON).content(body))
            .andExpect(status().is2xxSuccessful());
    }

    /** The id of the n-th slot offered on day +offset (e.g. "2026-11-17_home-0800"). */
    private String slot(String mode, int offset, int index) throws Exception {
        String json = mvc.perform(get("/api/slots?mode=" + mode + "&city=bengaluru&days=" + (offset + 1)))
            .andReturn().getResponse().getContentAsString();
        List<String> ids = JsonPath.read(json, "$[" + offset + "].slots[?(!@.express)].id");
        return ids.get(index);
    }

    private int booked(String slotId) {
        String[] parts = slotId.split("_", 2);
        List<Integer> n = jdbc.queryForList("select booked_count from slot_usage where slot_date = ?::date and slot_key = ?",
            Integer.class, parts[0], parts[1]);
        return n.isEmpty() ? 0 : n.get(0);
    }

    private String homeBooking(Customer c, String slotId, String coupon, String expectedTotal) {
        return """
            {"mode":"home","slotId":"%s","addressId":"%s",
             "lines":[{"itemId":"p-full-body-essential","patientIds":["%s","%s"]},{"itemId":"t-lipid-profile","patientIds":["%s"]}],
             "couponCode":%s,"paymentMethod":"upi","expectedTotal":%s}"""
            .formatted(slotId, c.address(), c.self(), c.mother(), c.mother(), coupon == null ? "null" : "\"" + coupon + "\"", expectedTotal);
    }

    private ResultActions book(String auth, String body) throws Exception {
        return mvc.perform(post("/api/me/bookings").header(HttpHeaders.AUTHORIZATION, auth)
            .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions action(String auth, String code, String what, String body) throws Exception {
        return mvc.perform(post("/api/me/bookings/" + code + "/" + what).header(HttpHeaders.AUTHORIZATION, auth)
            .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    @Test
    void placesAHomeBookingPricedOnTheServer() throws Exception {
        Customer c = customer();
        String slotId = slot("home", 1, 0);
        int before = booked(slotId);

        // 2 × 1599 + 1 × 499 = 3697; FAMILY20 → −739; free collection → 2958
        String json = book(c.auth(), homeBooking(c, slotId, "FAMILY20", "2958"))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.id").value(org.hamcrest.Matchers.matchesPattern("BK[A-Z0-9]{6}")))
            .andExpect(jsonPath("$.status").value("booked"))
            .andExpect(jsonPath("$.mode").value("home"))
            .andExpect(jsonPath("$.slot.id").value(slotId))
            .andExpect(jsonPath("$.address.city").value("Bengaluru"))
            .andExpect(jsonPath("$.centre").doesNotExist())
            .andExpect(jsonPath("$.patients[*].name").value(org.hamcrest.Matchers.contains("Anil Shah", "Kusum Shah")))
            .andExpect(jsonPath("$.lines[0].patientIds.length()").value(2))
            .andExpect(jsonPath("$.lines[1].price").value(499.0))
            .andExpect(jsonPath("$.bill.total").value(2958.0))
            .andExpect(jsonPath("$.bill.couponCode").value("FAMILY20"))
            .andExpect(jsonPath("$.payment.paid").value(true))
            .andExpect(jsonPath("$.timeline[0].note").value("Booking confirmed and paid"))
            .andReturn().getResponse().getContentAsString();
        assertThat(booked(slotId)).isEqualTo(before + 1);

        String code = JsonPath.read(json, "$.id");
        mvc.perform(get("/api/me/bookings").header(HttpHeaders.AUTHORIZATION, c.auth()))
            .andExpect(jsonPath("$[0].id").value(code));
        mvc.perform(get("/api/me/bookings/" + code).header(HttpHeaders.AUTHORIZATION, bearer())).andExpect(status().isNotFound());
    }

    @Test
    void refusesChangedPricesAndInvalidCouponsWithoutTakingTheSlot() throws Exception {
        Customer c = customer();
        String slotId = slot("home", 1, 1);
        int before = booked(slotId);
        book(c.auth(), homeBooking(c, slotId, null, "1000"))
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.code").value("PRICE_CHANGED"))
            .andExpect(jsonPath("$.message").value("Prices have changed since you started checkout. The new total is ₹3,697."));
        book(c.auth(), homeBooking(c, slotId, "HEALTH500", "null"))
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.code").value("COUPON_INVALID"))
            .andExpect(jsonPath("$.message").value("Add ₹302 more to use HEALTH500."));
        assertThat(booked(slotId)).isEqualTo(before);
    }

    @Test
    void onlyTheCustomersOwnPeopleAndAddressesCanBeUsed() throws Exception {
        Customer alice = customer();
        Customer bob = customer();
        String slotId = slot("home", 2, 0);
        String withBobsPatient = homeBooking(alice, slotId, null, "null").replace(alice.mother().toString(), bob.mother().toString());
        book(alice.auth(), withBobsPatient).andExpect(status().isUnprocessableContent());
        String withBobsAddress = homeBooking(alice, slotId, null, "null").replace(alice.address().toString(), bob.address().toString());
        book(alice.auth(), withBobsAddress)
            .andExpect(status().isUnprocessableContent())
            .andExpect(jsonPath("$.message").value("That address is no longer saved. Please choose another."));
        book(alice.auth(), homeBooking(alice, "2020-01-01_home-0700", null, "null"))
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.code").value("SLOT_UNAVAILABLE"));
    }

    @Test
    void labBookingsNeedACentreAndPayAtCollection() throws Exception {
        Customer c = customer();
        String body = """
            {"mode":"lab","slotId":"%s","centreId":"c-1","lines":[{"itemId":"t-lipid-profile","patientIds":["%s"]}],
             "paymentMethod":"cash","expectedTotal":499}""".formatted(slot("lab", 1, 0), c.self());
        book(c.auth(), body)
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.centre.id").value("c-1"))
            .andExpect(jsonPath("$.address").doesNotExist())
            .andExpect(jsonPath("$.bill.collectionFee").value(0.0))
            .andExpect(jsonPath("$.payment.paid").value(false))
            .andExpect(jsonPath("$.timeline[0].note").value("Booking confirmed · pay at collection"));
        book(c.auth(), body.replace("\"centreId\":\"c-1\",", "")).andExpect(status().isUnprocessableContent());
    }

    @Test
    void neverOverbooksASlotUnderConcurrentRequests() throws Exception {
        String slotId = slot("home", 5, 2);
        String[] parts = slotId.split("_", 2);
        jdbc.update("insert into slot_usage (slot_date, slot_key, booked_count) values (?::date, ?, 3) "
            + "on conflict (slot_date, slot_key) do update set booked_count = 3", parts[0], parts[1]); // capacity 5 → 2 left
        List<Customer> customers = new ArrayList<>();
        for (int i = 0; i < 6; i++) customers.add(customer());

        ExecutorService pool = Executors.newFixedThreadPool(6);
        try {
            List<Future<Integer>> results = new ArrayList<>();
            for (Customer c : customers) {
                Callable<Integer> call = () -> book(c.auth(), homeBooking(c, slotId, null, "null")).andReturn().getResponse().getStatus();
                results.add(pool.submit(call));
            }
            List<Integer> statuses = new ArrayList<>();
            for (Future<Integer> f : results) statuses.add(f.get());
            assertThat(statuses).filteredOn(s -> s == 201).hasSize(2);
            assertThat(statuses).filteredOn(s -> s == 409).hasSize(4);
        } finally {
            pool.shutdown();
        }
        assertThat(booked(slotId)).isEqualTo(5);
        mvc.perform(get("/api/slots?mode=home&city=bengaluru&days=6"))
            .andExpect(jsonPath("$[5].slots[?(@.id == '" + slotId + "')].available").value(org.hamcrest.Matchers.contains(0)));
    }

    @Test
    void rescheduleAndCancelMovePlacesAndFollowTheRules() throws Exception {
        Customer c = customer();
        String first = slot("home", 3, 0), second = slot("home", 3, 1);
        int firstBefore = booked(first), secondBefore = booked(second);
        String code = JsonPath.read(book(c.auth(), homeBooking(c, first, null, "null")).andReturn().getResponse().getContentAsString(), "$.id");

        action(c.auth(), code, "reschedule", "{\"slotId\":\"" + second + "\"}")
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.slot.id").value(second))
            .andExpect(jsonPath("$.timeline[1].status").value("booked"))
            .andExpect(jsonPath("$.timeline[1].note").value(org.hamcrest.Matchers.startsWith("Rescheduled to " + second.substring(0, 10))));
        assertThat(booked(first)).isEqualTo(firstBefore);
        assertThat(booked(second)).isEqualTo(secondBefore + 1);

        action(c.auth(), code, "cancel", "{\"reason\":\"Feeling unwell\"}")
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("cancelled"))
            .andExpect(jsonPath("$.cancelReason").value("Feeling unwell"))
            .andExpect(jsonPath("$.timeline[2].status").value("cancelled"));
        assertThat(booked(second)).isEqualTo(secondBefore);

        action(c.auth(), code, "cancel", "{\"reason\":\"again\"}")
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.code").value("BOOKING_LOCKED"));
        action(c.auth(), code, "cancel", "{\"reason\":\"\"}").andExpect(status().isBadRequest());
    }

    @Test
    void changesCloseAnHourBeforeTheSlot() throws Exception {
        Customer c = customer();
        String code = JsonPath.read(book(c.auth(), homeBooking(c, slot("home", 4, 0), null, "null"))
            .andReturn().getResponse().getContentAsString(), "$.id");
        LocalDateTime soon = LocalDateTime.now(IST).plusMinutes(30);
        jdbc.update("update booking set slot_date = ?, slot_start = ? where code = ?", soon.toLocalDate(), soon.toLocalTime(), code);
        action(c.auth(), code, "cancel", "{\"reason\":\"Change of plans\"}")
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.code").value("TOO_LATE"))
            .andExpect(jsonPath("$.message").value("Bookings can be changed up to 1 hour before the slot. Please contact support for help."));
    }

    @Test
    void autoAssignGivesHomeVisitsAnEmedic() throws Exception {
        Customer c = customer();
        String code = JsonPath.read(book(c.auth(), homeBooking(c, slot("home", 4, 1), null, "null"))
            .andReturn().getResponse().getContentAsString(), "$.id");
        assertThat(workflow.autoAssignDue(Instant.now().plusSeconds(60))).isGreaterThanOrEqualTo(1);
        mvc.perform(get("/api/me/bookings/" + code).header(HttpHeaders.AUTHORIZATION, c.auth()))
            .andExpect(jsonPath("$.status").value("assigned"))
            .andExpect(jsonPath("$.emedic.name").isString())
            .andExpect(jsonPath("$.emedic.rating").isNumber())
            .andExpect(jsonPath("$.timeline[1].status").value("assigned"))
            .andExpect(jsonPath("$.timeline[1].note").value(org.hamcrest.Matchers.endsWith("will collect your sample")));
    }
}
