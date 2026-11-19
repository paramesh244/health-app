package com.healthapp.controller;

import java.io.IOException;
import java.util.List;
import java.util.UUID;

import com.healthapp.dto.BookingDtos.BookingDto;
import com.healthapp.dto.ReportDtos.AdminReportDto;
import com.healthapp.dto.ReportDtos.NewSection;
import com.healthapp.dto.ReportDtos.ReportFile;
import com.healthapp.dto.ReportDtos.ReportUpload;
import com.healthapp.exception.BusinessRuleException;
import com.healthapp.service.AdminBookingService.AdminBookingView;
import com.healthapp.service.AdminBookingService;
import com.healthapp.util.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import tools.jackson.core.JacksonException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

/** Lab team (ADMIN/OPS; eMedics later): move a booking along and upload its reports. */
@Tag(name = "Admin · Bookings")
@RestController
@RequestMapping("/api/admin/bookings")
@RequiredArgsConstructor
public class AdminBookingController {

    private final AdminBookingService service;
    private final JsonMapper json;

    @Operation(summary = "A booking with all its reports (drafts included)")
    @GetMapping("/{code}")
    public AdminBookingView get(@PathVariable String code) {
        return service.view(code);
    }

    @Operation(summary = "Move one step: assigned → en-route → collected → processing. 409 BOOKING_LOCKED otherwise")
    @PostMapping("/{code}/advance")
    public BookingDto advance(@PathVariable String code) {
        return service.advance(code);
    }

    @Operation(summary = "Upload one person's report PDF (published straight away). When everyone in the booking has a "
        + "report, the booking becomes report-ready. 409 codes: SAMPLE_NOT_COLLECTED, REPORT_PUBLISHED (send replace=true to correct)")
    @PostMapping(path = "/{code}/reports", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public AdminReportDto upload(
        @AuthenticationPrincipal Jwt jwt,
        @PathVariable String code,
        @RequestParam UUID patientId,
        @Parameter(description = "The report PDF (max 10 MB)") @RequestPart("file") MultipartFile file,
        @Parameter(description = "Optional; defaults to the tests booked for this person") @RequestParam(required = false) String title,
        @Parameter(description = "Optional signing doctor") @RequestParam(required = false) String doctor,
        @Parameter(description = "Optional result values as JSON: [{\"name\":\"Lipid Profile\",\"parameters\":[{\"name\":\"HDL\","
            + "\"value\":38,\"unit\":\"mg/dL\",\"low\":40,\"high\":60,\"note\":null}]}]") @RequestParam(required = false) String results,
        @RequestParam(defaultValue = "false") boolean replace) throws IOException {
        ReportUpload upload = new ReportUpload(new ReportFile(file.getOriginalFilename(), file.getBytes()), title, doctor,
            parseResults(results), CurrentUser.id(jwt), replace);
        return service.uploadReport(code, patientId, upload);
    }

    private List<NewSection> parseResults(String results) {
        if (results == null || results.isBlank()) return null;
        try {
            return json.readValue(results, new TypeReference<List<NewSection>>() {});
        } catch (JacksonException e) {
            throw BusinessRuleException.badRequest("results must be a JSON list of sections: [{\"name\": …, \"parameters\": [ … ]}]");
        }
    }
}
