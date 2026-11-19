package com.healthapp.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;

import com.healthapp.dev.DemoLabPanel;
import com.healthapp.support.ReportFixtures;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;

/** Reports end to end: the dev lab simulator walks a booking to report-ready, then the customer reads the reports and PDFs. */
class ReportApiTest extends ReportFixtures {

    @Test
    void labSimulatorWalksTheBookingToReportReadyAndPublishesAReportPerPerson() throws Exception {
        Customer c = customerWithBooking(0);
        Instant t = Instant.now().plus(1, ChronoUnit.MINUTES);
        workflow.autoAssignDue(t);
        for (String expected : List.of("en-route", "collected", "processing", "report-ready")) {
            t = t.plus(1, ChronoUnit.MINUTES);
            lab.advanceDue(t);
            assertThat(statusOf(c)).isEqualTo(expected);
        }

        String list = mvc.perform(get("/api/me/reports").header(HttpHeaders.AUTHORIZATION, c.auth()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(2))
            .andExpect(jsonPath("$[*].bookingId").value(contains(c.booking(), c.booking())))
            .andExpect(jsonPath("$[*].patientName").value(containsInAnyOrder("Ravi Kumar", "Meena Kumar")))
            .andExpect(jsonPath("$[*].id").value(contains(
                org.hamcrest.Matchers.matchesPattern("RP[A-Z0-9]{6}"), org.hamcrest.Matchers.matchesPattern("RP[A-Z0-9]{6}"))))
            .andReturn().getResponse().getContentAsString();

        // the mother's report covers both of her tests; sections follow the body systems booked
        Map<String, Object> mother = JsonPath.<List<Map<String, Object>>>read(list, "$[?(@.patientName == 'Meena Kumar')]").get(0);
        assertThat(mother.get("title")).isEqualTo("Full Body Checkup — Essential + Lipid Profile");
        assertThat(mother.get("patientAge")).isEqualTo(70);
        assertThat(mother.get("patientGender")).isEqualTo("Female");
        assertThat(mother.get("patientId")).isEqualTo(c.mother().toString());
        assertThat(mother.get("doctor")).isEqualTo(DemoLabPanel.DOCTOR);
        List<String> sections = JsonPath.read(mother, "$.sections[*].name");
        assertThat(sections).containsExactly("Complete Blood Count", "Diabetes Screen", "Lipid Profile", "Liver Function",
            "Kidney Function", "Thyroid Profile");
        Map<String, Object> self = JsonPath.<List<Map<String, Object>>>read(list, "$[?(@.patientName == 'Ravi Kumar')]").get(0);
        assertThat(self.get("title")).isEqualTo("Full Body Checkup — Essential");

        // every parameter carries the server's flag, consistent with its range; female ranges for the mother
        List<Map<String, Object>> params = JsonPath.read(list, "$[*].sections[*].parameters[*]");
        assertThat(params).isNotEmpty().allSatisfy(p -> {
            double v = ((Number) p.get("value")).doubleValue(), lo = ((Number) p.get("low")).doubleValue(), hi = ((Number) p.get("high")).doubleValue();
            assertThat(p.get("flag")).isEqualTo(v < lo ? "low" : v > hi ? "high" : "normal");
            assertThat(p.containsKey("note")).isEqualTo(!"normal".equals(p.get("flag")));
        });
        List<Double> hbLow = JsonPath.read(mother, "$.sections[0].parameters[?(@.name == 'Haemoglobin')].low");
        assertThat(hbLow).containsExactly(12.0);

        // timeline and booking link to the reports
        String code = JsonPath.read(list, "$[0].id");
        mvc.perform(get("/api/me/bookings/" + c.booking()).header(HttpHeaders.AUTHORIZATION, c.auth()))
            .andExpect(jsonPath("$.reportIds.length()").value(2))
            .andExpect(jsonPath("$.reportIds").value(org.hamcrest.Matchers.hasItem(code)))
            .andExpect(jsonPath("$.timeline[*].status").value(contains("booked", "assigned", "en-route", "collected", "processing", "report-ready")))
            .andExpect(jsonPath("$.timeline[2].note").value(org.hamcrest.Matchers.endsWith(" is on the way")))
            .andExpect(jsonPath("$.timeline[3].note").value("Sample collected"))
            .andExpect(jsonPath("$.timeline[4].note").value("Sample received at lab"))
            .andExpect(jsonPath("$.timeline[5].note").value("All 2 reports are ready"));
        mvc.perform(get("/api/me/bookings").header(HttpHeaders.AUTHORIZATION, c.auth()))
            .andExpect(jsonPath("$[0].reportIds.length()").value(2));
        mvc.perform(get("/api/me/reports/" + code).header(HttpHeaders.AUTHORIZATION, c.auth()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.id").value(code))
            .andExpect(jsonPath("$.collectedAt").exists())
            .andExpect(jsonPath("$.reportedAt").exists());

        // each simulated report also has a (demo) PDF the customer can open or download
        assertThat(mother.get("document")).isNotNull();
        String motherCode = (String) mother.get("id");
        assertThat(JsonPath.<String>read(mother, "$.document.name")).isEqualTo(motherCode + "-Meena-Kumar.pdf");
        assertThat(JsonPath.<Integer>read(mother, "$.document.size")).isPositive();
        byte[] pdf = mvc.perform(get("/api/me/reports/" + motherCode + "/file").header(HttpHeaders.AUTHORIZATION, c.auth()))
            .andExpect(status().isOk())
            .andExpect(header().string(HttpHeaders.CONTENT_TYPE, "application/pdf"))
            .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "private, no-store"))
            .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION, org.hamcrest.Matchers.startsWith("inline;")))
            .andReturn().getResponse().getContentAsByteArray();
        assertThat(new String(pdf, 0, 5, java.nio.charset.StandardCharsets.US_ASCII)).isEqualTo("%PDF-");
        assertThat(new String(pdf, java.nio.charset.StandardCharsets.ISO_8859_1)).contains("Meena Kumar", "Lipid Profile", "%%EOF");
        mvc.perform(get("/api/me/reports/" + motherCode + "/file?download=true").header(HttpHeaders.AUTHORIZATION, c.auth()))
            .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION, org.hamcrest.Matchers.startsWith("attachment;")));
    }

    @Test
    void reportsAreOnlyVisibleToTheirOwnerAndCanBeFilteredByPerson() throws Exception {
        Customer c = customerWithBooking(1);
        runLab(4);
        String list = mvc.perform(get("/api/me/reports").header(HttpHeaders.AUTHORIZATION, c.auth()))
            .andReturn().getResponse().getContentAsString();
        String code = JsonPath.read(list, "$[0].id");

        mvc.perform(get("/api/me/reports?patientId=" + c.mother()).header(HttpHeaders.AUTHORIZATION, c.auth()))
            .andExpect(jsonPath("$.length()").value(1))
            .andExpect(jsonPath("$[0].patientName").value("Meena Kumar"));

        String stranger = bearer();
        mvc.perform(get("/api/me/reports").header(HttpHeaders.AUTHORIZATION, stranger))
            .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(get("/api/me/reports/" + code).header(HttpHeaders.AUTHORIZATION, stranger)).andExpect(status().isNotFound());
        mvc.perform(get("/api/me/reports/" + code + "/file").header(HttpHeaders.AUTHORIZATION, stranger)).andExpect(status().isNotFound());
        mvc.perform(get("/api/admin/reports/" + code + "/file").header(HttpHeaders.AUTHORIZATION, stranger)).andExpect(status().isForbidden());
        mvc.perform(get("/api/me/reports")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/me/reports?patientId=nope").header(HttpHeaders.AUTHORIZATION, c.auth())).andExpect(status().isBadRequest());
    }

    @Test
    void draftReportsAreHidden() throws Exception {
        Customer c = customerWithBooking(2);
        runLab(4);
        String code = jdbc.queryForObject(
            "select r.code from lab_report r join booking b on b.id = r.booking_id where b.code = ? and r.patient_id = ?",
            String.class, c.booking(), c.mother());
        jdbc.update("update lab_report set status = 'draft' where code = ?", code);

        mvc.perform(get("/api/me/reports").header(HttpHeaders.AUTHORIZATION, c.auth()))
            .andExpect(jsonPath("$.length()").value(1))
            .andExpect(jsonPath("$[0].patientName").value("Ravi Kumar"));
        mvc.perform(get("/api/me/reports/" + code).header(HttpHeaders.AUTHORIZATION, c.auth())).andExpect(status().isNotFound());
        mvc.perform(get("/api/me/reports/" + code + "/file").header(HttpHeaders.AUTHORIZATION, c.auth())).andExpect(status().isNotFound());
        mvc.perform(get("/api/me/bookings/" + c.booking()).header(HttpHeaders.AUTHORIZATION, c.auth()))
            .andExpect(jsonPath("$.reportIds.length()").value(1));
    }
}
