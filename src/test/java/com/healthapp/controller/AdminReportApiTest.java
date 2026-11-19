package com.healthapp.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import java.util.stream.Stream;

import com.healthapp.support.ReportFixtures;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;

/** The lab team uploads report PDFs (optionally with result values); customers then see and download them. */
class AdminReportApiTest extends ReportFixtures {

    private static final Path STORAGE = Path.of("target/test-reports");
    private static final String RESULTS = """
        [{"name":"Lipid Profile","parameters":[
          {"name":"HDL Cholesterol","value":38,"unit":"mg/dL","low":40,"high":60,"note":"Low HDL"},
          {"name":"LDL Cholesterol","value":110,"unit":"mg/dL","low":50,"high":130}]}]""";

    private static byte[] pdf(String text) {
        return ("%PDF-1.4\n% " + text + "\n%%EOF\n").getBytes(StandardCharsets.ISO_8859_1);
    }

    private ResultActions upload(String auth, String booking, UUID patientId, byte[] file, String... params) throws Exception {
        MockMultipartHttpServletRequestBuilder req = multipart("/api/admin/bookings/" + booking + "/reports");
        if (file != null) req.file(new MockMultipartFile("file", "scans/" + patientId + ".pdf", "application/pdf", file));
        if (patientId != null) req.param("patientId", patientId.toString());
        for (int i = 0; i < params.length; i += 2) req.param(params[i], params[i + 1]);
        return mvc.perform(req.header(HttpHeaders.AUTHORIZATION, auth));
    }

    private ResultActions advance(String booking) throws Exception {
        return mvc.perform(post("/api/admin/bookings/" + booking + "/advance").header(HttpHeaders.AUTHORIZATION, adminBearer()));
    }

    private byte[] customerFile(Customer c, String report) throws Exception {
        return mvc.perform(get("/api/me/reports/" + report + "/file").header(HttpHeaders.AUTHORIZATION, c.auth()))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
    }

    private List<Path> storedFiles(String booking) throws IOException {
        Path dir = STORAGE.resolve(booking);
        if (!Files.isDirectory(dir)) return List.of();
        try (Stream<Path> files = Files.list(dir)) {
            return files.toList();
        }
    }

    @Test
    void labTeamUploadsPdfsAndTheCustomerGetsThem() throws Exception {
        Customer c = customerWithBooking(4);
        assignAll();
        String admin = adminBearer();

        // only staff; and only once the sample is collected
        upload(c.auth(), c.booking(), c.mother(), pdf("x")).andExpect(status().isForbidden());
        upload(admin, c.booking(), c.mother(), pdf("x"))
            .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("SAMPLE_NOT_COLLECTED"));
        advance(c.booking()).andExpect(jsonPath("$.booking.status").value("en-route"));
        advance(c.booking()).andExpect(jsonPath("$.booking.status").value("collected"))
            .andExpect(jsonPath("$.booking.timeline[?(@.status == 'collected')].note").value(org.hamcrest.Matchers.contains("Sample collected")));

        // PDF only: published straight away, no values, default title
        byte[] first = pdf("Meena v1");
        String json = upload(admin, c.booking(), c.mother(), first)
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.id").value(org.hamcrest.Matchers.matchesPattern("RP[A-Z0-9]{6}")))
            .andExpect(jsonPath("$.status").value("published"))
            .andExpect(jsonPath("$.fileName").value(c.mother() + ".pdf"))
            .andExpect(jsonPath("$.fileSize").value(first.length))
            .andExpect(jsonPath("$.resultCount").value(0))
            .andExpect(jsonPath("$.uploadedBy").exists())
            .andReturn().getResponse().getContentAsString();
        String motherReport = JsonPath.read(json, "$.id");
        assertThat(statusOf(c)).isEqualTo("collected"); // the other person's report is still to come
        mvc.perform(get("/api/me/reports").header(HttpHeaders.AUTHORIZATION, c.auth()))
            .andExpect(jsonPath("$.length()").value(1))
            .andExpect(jsonPath("$[0].title").value("Full Body Checkup — Essential + Lipid Profile"))
            .andExpect(jsonPath("$[0].sections.length()").value(0))
            .andExpect(jsonPath("$[0].doctor").doesNotExist())
            .andExpect(jsonPath("$[0].document.name").value(motherReport + "-Meena-Kumar.pdf"))
            .andExpect(jsonPath("$[0].document.size").value(first.length));
        assertThat(customerFile(c, motherReport)).isEqualTo(first);

        // a correction needs replace=true; it swaps the PDF (old file deleted), adds values, keeps the report id
        upload(admin, c.booking(), c.mother(), pdf("again"))
            .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("REPORT_PUBLISHED"));
        byte[] second = pdf("Meena v2 corrected");
        upload(admin, c.booking(), c.mother(), second, "replace", "true", "results", RESULTS, "doctor", "Dr. Asha Rao, MD")
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.id").value(motherReport))
            .andExpect(jsonPath("$.resultCount").value(2));
        assertThat(customerFile(c, motherReport)).isEqualTo(second);
        assertThat(storedFiles(c.booking())).hasSize(1);
        mvc.perform(get("/api/me/reports/" + motherReport).header(HttpHeaders.AUTHORIZATION, c.auth()))
            .andExpect(jsonPath("$.doctor").value("Dr. Asha Rao, MD"))
            .andExpect(jsonPath("$.sections[0].name").value("Lipid Profile"))
            .andExpect(jsonPath("$.sections[0].parameters[0].flag").value("low"))
            .andExpect(jsonPath("$.sections[0].parameters[0].note").value("Low HDL"))
            .andExpect(jsonPath("$.sections[0].parameters[1].flag").value("normal"));

        // the last person's report completes the booking
        upload(admin, c.booking(), c.self(), pdf("Ravi"), "title", "Full Body Checkup").andExpect(status().isCreated());
        assertThat(statusOf(c)).isEqualTo("report-ready");
        mvc.perform(get("/api/me/bookings/" + c.booking()).header(HttpHeaders.AUTHORIZATION, c.auth()))
            .andExpect(jsonPath("$.reportIds.length()").value(2))
            .andExpect(jsonPath("$.timeline[?(@.status == 'report-ready')].note").value(org.hamcrest.Matchers.contains("All 2 reports are ready")));
        mvc.perform(get("/api/admin/bookings/" + c.booking()).header(HttpHeaders.AUTHORIZATION, admin))
            .andExpect(jsonPath("$.booking.status").value("report-ready"))
            .andExpect(jsonPath("$.reports.length()").value(2))
            .andExpect(jsonPath("$.reports[?(@.patientName == 'Ravi Kumar')].title").value(org.hamcrest.Matchers.contains("Full Body Checkup")));
        byte[] staffCopy = mvc.perform(get("/api/admin/reports/" + motherReport + "/file").header(HttpHeaders.AUTHORIZATION, admin))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
        assertThat(staffCopy).isEqualTo(second);
        advance(c.booking()).andExpect(status().isConflict());
    }

    @Test
    void rejectsBadUploadsWithoutLeavingFilesBehind() throws Exception {
        Customer c = customerWithBooking(4);
        assignAll();
        advance(c.booking());
        advance(c.booking());
        String admin = adminBearer();

        upload(admin, c.booking(), c.mother(), "hello".getBytes())
            .andExpect(status().isUnprocessableContent()).andExpect(jsonPath("$.code").value("NOT_A_PDF"));
        upload(admin, c.booking(), c.mother(), null).andExpect(status().isBadRequest());
        upload(admin, c.booking(), null, pdf("x")).andExpect(status().isBadRequest());
        upload(admin, c.booking(), c.mother(), pdf("x"), "results", "{not json").andExpect(status().isBadRequest());
        upload(admin, c.booking(), c.mother(), pdf("x"), "results",
            "[{\"name\":\"Lipids\",\"parameters\":[{\"name\":\"HDL\",\"value\":1,\"unit\":\"mg/dL\",\"low\":60,\"high\":40}]}]")
            .andExpect(status().isUnprocessableContent())
            .andExpect(jsonPath("$.message").value("HDL: the range low must not be above the high."));
        upload(admin, c.booking(), UUID.randomUUID(), pdf("x"))
            .andExpect(status().isUnprocessableContent())
            .andExpect(jsonPath("$.message").value("That person is not part of booking " + c.booking() + "."));
        upload(admin, "BKNOPE00", c.mother(), pdf("x")).andExpect(status().isNotFound());

        byte[] huge = Arrays.copyOf(pdf("big"), 10 * 1024 * 1024 + 1);
        upload(admin, c.booking(), c.mother(), huge)
            .andExpect(status().isPayloadTooLarge()).andExpect(jsonPath("$.code").value("FILE_TOO_LARGE"));

        assertThat(storedFiles(c.booking())).isEmpty();
        assertThat(statusOf(c)).isEqualTo("collected");
        mvc.perform(get("/api/me/reports").header(HttpHeaders.AUTHORIZATION, c.auth())).andExpect(jsonPath("$.length()").value(0));
    }
}
