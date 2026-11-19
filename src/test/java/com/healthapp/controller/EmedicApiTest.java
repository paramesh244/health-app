package com.healthapp.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

import com.healthapp.support.ReportFixtures;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.ResultActions;

/** eMedics log in with username + password and work only on the bookings assigned to them. */
class EmedicApiTest extends ReportFixtures {

    record Emedic(String id, String username, String auth) {}

    private Emedic newEmedic(String name) throws Exception {
        String username = newUsername("em");
        String json = mvc.perform(post("/api/admin/emedics").header(HttpHeaders.AUTHORIZATION, adminBearer()).contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"name":"%s","phone":"+91 98000 11111","city":"bengaluru","username":"%s","password":"Temp-pass-001"}""".formatted(name, username)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.account.role").value("EMEDIC"))
            .andExpect(jsonPath("$.account.mustChangePassword").value(true))
            .andReturn().getResponse().getContentAsString();
        return new Emedic(JsonPath.read(json, "$.id"), username, firstLogin(username, "Temp-pass-001"));
    }

    private void assign(String booking, String emedicId) throws Exception {
        mvc.perform(post("/api/admin/bookings/" + booking + "/assign").header(HttpHeaders.AUTHORIZATION, adminBearer())
            .contentType(MediaType.APPLICATION_JSON).content("{\"emedicId\":\"" + emedicId + "\"}")).andExpect(status().isOk());
    }

    private ResultActions as(Emedic e, org.springframework.test.web.servlet.request.AbstractMockHttpServletRequestBuilder<?> req) throws Exception {
        return mvc.perform(req.header(HttpHeaders.AUTHORIZATION, e.auth()));
    }

    private ResultActions upload(Emedic e, String booking, UUID patientId, String text) throws Exception {
        return as(e, multipart("/api/emedic/bookings/" + booking + "/reports")
            .file(new MockMultipartFile("file", "scan.pdf", "application/pdf", ("%PDF-1.4\n% " + text + "\n%%EOF").getBytes(StandardCharsets.ISO_8859_1)))
            .param("patientId", patientId.toString()));
    }

    @Test
    void anEmedicWorksThroughTheirOwnBookings() throws Exception {
        Emedic priya = newEmedic("Priya Test");
        Emedic other = newEmedic("Other Test");
        Customer c = customerWithBooking(9, 0);
        Customer notMine = customerWithBooking(9, 1);
        assign(c.booking(), priya.id());
        assign(notMine.booking(), other.id());

        // only their own jobs, with what they need at the door
        as(priya, get("/api/emedic/bookings"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(1))
            .andExpect(jsonPath("$[0].booking.id").value(c.booking()))
            .andExpect(jsonPath("$[0].booking.address.line1").value("4 Brigade Road"))
            .andExpect(jsonPath("$[0].booking.patients.length()").value(2))
            .andExpect(jsonPath("$[0].customer.phone").exists());
        as(priya, get("/api/emedic/bookings/" + notMine.booking())).andExpect(status().isNotFound());
        as(priya, post("/api/emedic/bookings/" + notMine.booking() + "/advance")).andExpect(status().isNotFound());
        as(priya, get("/api/admin/bookings")).andExpect(status().isForbidden());

        // on the way → collected; the lab takes it from there
        as(priya, post("/api/emedic/bookings/" + c.booking() + "/advance"))
            .andExpect(jsonPath("$.booking.status").value("en-route"))
            .andExpect(jsonPath("$.booking.timeline[-1].note").value("Priya Test is on the way"));
        upload(priya, c.booking(), c.mother(), "too early").andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("SAMPLE_NOT_COLLECTED"));
        as(priya, post("/api/emedic/bookings/" + c.booking() + "/advance")).andExpect(jsonPath("$.booking.status").value("collected"));
        as(priya, post("/api/emedic/bookings/" + c.booking() + "/advance")).andExpect(status().isConflict());

        // they can upload the reports; with both people done the booking is report-ready
        upload(priya, c.booking(), c.mother(), "mother").andExpect(status().isCreated());
        String self = upload(priya, c.booking(), c.self(), "self").andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String myId = JsonPath.read(mvc.perform(get("/api/staff/me").header(HttpHeaders.AUTHORIZATION, priya.auth()))
            .andReturn().getResponse().getContentAsString(), "$.id");
        assertThat(JsonPath.<String>read(self, "$.uploadedBy")).isEqualTo(myId);
        assertThat(statusOf(c)).isEqualTo("report-ready");
        mvc.perform(get("/api/me/reports").header(HttpHeaders.AUTHORIZATION, c.auth())).andExpect(jsonPath("$.length()").value(2));

        // the admin sees the collection count and the day's workload
        String admin = mvc.perform(get("/api/admin/emedics").header(HttpHeaders.AUTHORIZATION, adminBearer()))
            .andReturn().getResponse().getContentAsString();
        assertThat(JsonPath.<java.util.List<Integer>>read(admin, "$[?(@.id == '" + priya.id() + "')].collections")).containsExactly(1);
        String day = JsonPath.read(mvc.perform(get("/api/me/bookings/" + c.booking()).header(HttpHeaders.AUTHORIZATION, c.auth()))
            .andReturn().getResponse().getContentAsString(), "$.slot.date");
        mvc.perform(get("/api/admin/emedics/" + priya.id() + "/bookings?date=" + day).header(HttpHeaders.AUTHORIZATION, adminBearer()))
            .andExpect(jsonPath("$[0].booking.id").value(c.booking()));
        as(priya, get("/api/emedic/bookings?date=" + day)).andExpect(jsonPath("$[0].booking.status").value("report-ready"));
        as(priya, get("/api/emedic/bookings")).andExpect(jsonPath("$.length()").value(0)); // nothing open any more
    }

    @Test
    void disablingAnEmedicLocksThemOutAtOnce() throws Exception {
        Emedic e = newEmedic("Leaving Test");
        as(e, get("/api/emedic/bookings")).andExpect(status().isOk());
        mvc.perform(put("/api/admin/emedics/" + e.id()).header(HttpHeaders.AUTHORIZATION, adminBearer()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Leaving Test\",\"phone\":\"+91 98000 11111\",\"city\":\"bengaluru\",\"active\":false}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.active").value(false))
            .andExpect(jsonPath("$.account.active").value(false));
        // their still-valid token stops working, and they can't log in
        as(e, get("/api/emedic/bookings")).andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("ACCOUNT_DISABLED"));
        staffLogin(e.username(), STAFF_PASSWORD).andExpect(status().isForbidden());
        // inactive eMedics can't be assigned
        Customer c = customerWithBooking(9, 2);
        mvc.perform(post("/api/admin/bookings/" + c.booking() + "/assign").header(HttpHeaders.AUTHORIZATION, adminBearer())
                .contentType(MediaType.APPLICATION_JSON).content("{\"emedicId\":\"" + e.id() + "\"}"))
            .andExpect(status().isUnprocessableContent());
    }

    @Test
    void seededEmedicsCanBeGivenALogin() throws Exception {
        String seeded = jdbc.queryForObject("select id::text from emedic where name = 'Lakshmi Rao'", String.class);
        String username = newUsername("lakshmi");
        String url = "/api/admin/emedics/" + seeded + "/login";
        mvc.perform(post(url).header(HttpHeaders.AUTHORIZATION, adminBearer()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"" + username + "\",\"password\":\"Temp-pass-001\"}"))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.role").value("EMEDIC")).andExpect(jsonPath("$.emedicId").value(seeded));
        mvc.perform(post(url).header(HttpHeaders.AUTHORIZATION, adminBearer()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"" + newUsername("again") + "\",\"password\":\"Temp-pass-001\"}"))
            .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("LOGIN_EXISTS"));
        mvc.perform(get("/api/emedic/bookings").header(HttpHeaders.AUTHORIZATION, firstLogin(username, "Temp-pass-001"))).andExpect(status().isOk());
    }

    @Test
    void anAdminCanResetAnEmedicPassword() throws Exception {
        Emedic e = newEmedic("Forgetful Test");
        mvc.perform(post("/api/admin/emedics/" + e.id() + "/password").header(HttpHeaders.AUTHORIZATION, adminBearer())
                .contentType(MediaType.APPLICATION_JSON).content("{\"password\":\"Reset-pass-002\"}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.mustChangePassword").value(true));
        staffLogin(e.username(), STAFF_PASSWORD).andExpect(status().isUnauthorized());
        String temp = bearerOf(staffLogin(e.username(), "Reset-pass-002").andExpect(jsonPath("$.staff.mustChangePassword").value(true)));
        mvc.perform(get("/api/emedic/bookings").header(HttpHeaders.AUTHORIZATION, temp)).andExpect(status().isForbidden());
    }
}
