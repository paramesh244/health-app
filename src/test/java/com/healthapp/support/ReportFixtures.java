package com.healthapp.support;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

import com.healthapp.IntegrationTest;
import com.healthapp.dev.DevLabSimulator;
import com.healthapp.service.BookingWorkflow;
import com.jayway.jsonpath.JsonPath;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;

/** Customers with a two-person home booking, for the report tests. */
public abstract class ReportFixtures extends IntegrationTest {

    @Autowired
    protected JdbcTemplate jdbc;

    @Autowired
    protected BookingWorkflow workflow;

    @Autowired
    protected DevLabSimulator lab;

    public record Customer(String auth, UUID self, UUID mother, String booking) {}

    /** Full Body Essential for both people, Lipid Profile for the mother, on day +4 (slot index picks the hour). */
    protected Customer customerWithBooking(int slotIndex) throws Exception {
        return customerWithBooking(4, slotIndex);
    }

    /** Same, on day +{@code day} (0 = today; later tests use other days so slots don't fill up). */
    protected Customer customerWithBooking(int day, int slotIndex) throws Exception {
        String auth = bearer();
        UUID self = UUID.randomUUID(), mother = UUID.randomUUID(), address = UUID.randomUUID();
        putJson(auth, "/api/me/patients/" + self, "{\"name\":\"Ravi Kumar\",\"age\":45,\"gender\":\"Male\",\"relation\":\"Self\"}");
        putJson(auth, "/api/me/patients/" + mother, "{\"name\":\"Meena Kumar\",\"age\":70,\"gender\":\"Female\",\"relation\":\"Mother\"}");
        putJson(auth, "/api/me/addresses/" + address, "{\"label\":\"Home\",\"line1\":\"4 Brigade Road\",\"pincode\":\"560001\"}");
        String slots = mvc.perform(get("/api/slots?mode=home&city=bengaluru&days=" + (day + 1))).andReturn().getResponse().getContentAsString();
        List<String> ids = JsonPath.read(slots, "$[" + day + "].slots[?(!@.express)].id");
        String body = """
            {"mode":"home","slotId":"%s","addressId":"%s",
             "lines":[{"itemId":"p-full-body-essential","patientIds":["%s","%s"]},{"itemId":"t-lipid-profile","patientIds":["%s"]}],
             "paymentMethod":"upi"}""".formatted(ids.get(slotIndex), address, self, mother, mother);
        String json = mvc.perform(post("/api/me/bookings").header(HttpHeaders.AUTHORIZATION, auth)
                .contentType(MediaType.APPLICATION_JSON).content(body))
            .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return new Customer(auth, self, mother, JsonPath.read(json, "$.id"));
    }

    protected void putJson(String auth, String url, String body) throws Exception {
        mvc.perform(put(url).header(HttpHeaders.AUTHORIZATION, auth).contentType(MediaType.APPLICATION_JSON).content(body))
            .andExpect(status().is2xxSuccessful());
    }

    protected String statusOf(Customer c) throws Exception {
        String json = mvc.perform(get("/api/me/bookings/" + c.booking()).header(HttpHeaders.AUTHORIZATION, c.auth()))
            .andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.status");
    }

    /** Assigns (dev job), then runs the lab simulator one step at a time, a minute apart. */
    protected void runLab(int steps) {
        Instant t = Instant.now().plus(1, ChronoUnit.MINUTES);
        workflow.autoAssignDue(t);
        for (int i = 0; i < steps; i++) {
            t = t.plus(1, ChronoUnit.MINUTES);
            lab.advanceDue(t);
        }
    }

    /** Assigns every waiting booking (dev job) so the admin can move them along. */
    protected void assignAll() {
        workflow.autoAssignDue(Instant.now().plus(1, ChronoUnit.MINUTES));
    }
}
