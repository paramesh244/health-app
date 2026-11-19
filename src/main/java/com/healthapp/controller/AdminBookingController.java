package com.healthapp.controller;

import java.io.IOException;
import java.time.LocalDate;
import java.util.UUID;

import com.healthapp.dto.PageDto;
import com.healthapp.dto.ReportDtos.AdminReportDto;
import com.healthapp.dto.StaffBookingDtos.AdminCancelRequest;
import com.healthapp.dto.StaffBookingDtos.AssignRequest;
import com.healthapp.dto.StaffBookingDtos.BookingRow;
import com.healthapp.dto.StaffBookingDtos.StaffBookingView;
import com.healthapp.exception.BusinessRuleException;
import com.healthapp.service.AdminBookingService;
import com.healthapp.util.CurrentStaff;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/** ADMIN: bookings — search, assign an eMedic, move along, cancel, mark paid, upload reports. */
@Tag(name = "Admin · Bookings")
@RestController
@RequestMapping("/api/admin/bookings")
@RequiredArgsConstructor
public class AdminBookingController {

    private final AdminBookingService service;
    private final ReportUploads uploads;

    @Operation(summary = "Search, newest slot first. status: a status or 'active'; date: slot date; q: booking code, customer phone or name")
    @GetMapping
    public PageDto<BookingRow> search(@RequestParam(required = false) String status, @RequestParam(required = false) LocalDate date,
                                      @RequestParam(required = false) String city, @RequestParam(required = false) String mode,
                                      @RequestParam(required = false) UUID emedicId, @RequestParam(required = false) String q,
                                      @RequestParam(defaultValue = "0") @Min(0) int page,
                                      @RequestParam(defaultValue = "25") @Min(1) @Max(100) int size) {
        return service.search(status, date, city, mode, emedicId, q, page, size);
    }

    @Operation(summary = "A booking, its customer and all its reports (drafts included)")
    @GetMapping("/{code}")
    public StaffBookingView get(@PathVariable String code) {
        return service.view(code);
    }

    @Operation(summary = "Assign (or reassign, until on the way) an eMedic. Home visits need emedicId; lab visits send none")
    @PostMapping("/{code}/assign")
    public StaffBookingView assign(@AuthenticationPrincipal Jwt jwt, @PathVariable String code, @RequestBody AssignRequest req) {
        UUID emedicId;
        try {
            emedicId = req.emedicId() == null || req.emedicId().isBlank() ? null : UUID.fromString(req.emedicId());
        } catch (IllegalArgumentException e) {
            throw BusinessRuleException.badRequest("emedicId is not a valid id");
        }
        return service.assign(CurrentStaff.of(jwt), code, emedicId);
    }

    @Operation(summary = "Move one step: assigned → en-route → collected → processing. 409 BOOKING_LOCKED otherwise")
    @PostMapping("/{code}/advance")
    public StaffBookingView advance(@AuthenticationPrincipal Jwt jwt, @PathVariable String code) {
        return service.advance(CurrentStaff.of(jwt), code);
    }

    @Operation(summary = "Cancel (until the report is out); frees the slot. The reason is shown to the customer")
    @PostMapping("/{code}/cancel")
    public StaffBookingView cancel(@AuthenticationPrincipal Jwt jwt, @PathVariable String code, @Valid @RequestBody AdminCancelRequest req) {
        return service.cancel(CurrentStaff.of(jwt), code, req.reason());
    }

    @Operation(summary = "Mark as paid (e.g. cash collected)")
    @PostMapping("/{code}/paid")
    public StaffBookingView markPaid(@AuthenticationPrincipal Jwt jwt, @PathVariable String code) {
        return service.markPaid(CurrentStaff.of(jwt), code);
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
        @Parameter(description = ReportUploads.RESULTS_HELP) @RequestParam(required = false) String results,
        @RequestParam(defaultValue = "false") boolean replace) throws IOException {
        CurrentStaff me = CurrentStaff.of(jwt);
        return service.uploadReport(me, code, patientId, uploads.build(file, title, doctor, results, me.id(), replace));
    }
}
