package com.healthapp.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;

import com.healthapp.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

class SlotApiTest extends IntegrationTest {

    @Autowired
    JdbcTemplate jdbc;

    private String days(String query) throws Exception {
        return mvc.perform(get("/api/slots?" + query)).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
    }

    @Test
    void returnsSevenDaysOfSeededSlots() throws Exception {
        String json = days("mode=lab&city=bengaluru");
        List<String> dates = JsonPath.read(json, "$[*].date");
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));
        assertThat(dates).hasSize(7).first().isEqualTo(today.toString());
        List<Map<String, Object>> tomorrow = JsonPath.read(json, "$[1].slots");
        assertThat(tomorrow).hasSize(12);
        // capacity 6 minus whatever other tests have booked into this slot
        List<Integer> booked = jdbc.queryForList(
            "select booked_count from slot_usage where slot_date = ? and slot_key = 'lab-0700'", Integer.class, today.plusDays(1));
        assertThat(tomorrow.get(0)).containsEntry("id", today.plusDays(1) + "_lab-0700")
            .containsEntry("start", "07:00").containsEntry("end", "07:30").containsEntry("period", "Morning")
            .containsEntry("available", 6 - (booked.isEmpty() ? 0 : booked.get(0))).doesNotContainKey("express");
    }

    @Test
    void todaysSlotsStartAtLeastAnHourFromNow() throws Exception {
        LocalDateTime now = LocalDateTime.now(ZoneId.of("Asia/Kolkata"));
        List<String> starts = JsonPath.read(days("mode=home"), "$[0].slots[?(!@.express)].start");
        starts.forEach(s -> assertThat(now.toLocalDate().atTime(java.time.LocalTime.parse(s))).isAfterOrEqualTo(now.plusMinutes(59)));
    }

    @Test
    void blackoutsAndBookingsAreApplied() throws Exception {
        LocalDate day = LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(2);
        jdbc.update("insert into slot_blackout (date, mode, city_slug, reason) values (?, 'lab', 'pune', 'Lab audit')", day);
        jdbc.update("insert into slot_usage (slot_date, slot_key, booked_count) values (?, 'home-0700', 4)", day);
        try {
            assertThat((List<?>) JsonPath.read(days("mode=lab&city=pune"), "$[2].slots")).isEmpty();
            assertThat((List<?>) JsonPath.read(days("mode=lab&city=delhi"), "$[2].slots")).hasSize(12);
            assertThat((List<Integer>) JsonPath.read(days("mode=home"), "$[2].slots[?(@.start == '07:00')].available")).containsExactly(1);
        } finally {
            jdbc.update("delete from slot_blackout where date = ?", day);
            jdbc.update("delete from slot_usage where slot_date = ?", day);
        }
    }

    @Test
    void validatesParameters() throws Exception {
        mvc.perform(get("/api/slots?mode=drive")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/slots?mode=home&days=30")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/slots")).andExpect(status().isBadRequest());
    }
}
