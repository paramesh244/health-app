package com.healthapp.controller;

import java.io.IOException;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import com.healthapp.dto.ReportDtos.AdminReportDto;
import com.healthapp.dto.StaffBookingDtos.StaffBookingView;
import com.healthapp.service.EmedicService;
import com.healthapp.util.CurrentStaff;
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

/** EMEDIC: the signed-in eMedic's own bookings. */
@Tag(name = "eMedic", description = "Bookings assigned to the signed-in eMedic")
@RestController
@RequestMapping("/api/emedic/bookings")
@RequiredArgsConstructor
public class EmedicController {

    private final EmedicService service;
    private final ReportUploads uploads;

    @Operation(summary = "Open jobs (assigned, on the way, collected) or, with date, every booking that day. Earliest slot first")
    @GetMapping
    public List<StaffBookingView> list(@AuthenticationPrincipal Jwt jwt, @RequestParam(required = false) LocalDate date) {
        return service.bookings(CurrentStaff.of(jwt), date);
    }

    @GetMapping("/{code}")
    public StaffBookingView get(@AuthenticationPrincipal Jwt jwt, @PathVariable String code) {
        return service.booking(CurrentStaff.of(jwt), code);
    }

    @Operation(summary = "Next step: assigned → en-route (on the way) → collected. 409 BOOKING_LOCKED after that")
    @PostMapping("/{code}/advance")
    public StaffBookingView advance(@AuthenticationPrincipal Jwt jwt, @PathVariable String code) {
        return service.advance(CurrentStaff.of(jwt), code);
    }

    @Operation(summary = "Upload one person's report PDF, same rules as the admin upload")
    @PostMapping(path = "/{code}/reports", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public AdminReportDto upload(
        @AuthenticationPrincipal Jwt jwt,
        @PathVariable String code,
        @RequestParam UUID patientId,
        @Parameter(description = "The report PDF (max 10 MB)") @RequestPart("file") MultipartFile file,
        @RequestParam(required = false) String title,
        @RequestParam(required = false) String doctor,
        @Parameter(description = ReportUploads.RESULTS_HELP) @RequestParam(required = false) String results,
        @RequestParam(defaultValue = "false") boolean replace) throws IOException {
        CurrentStaff me = CurrentStaff.of(jwt);
        return service.uploadReport(me, code, patientId, uploads.build(file, title, doctor, results, me.id(), replace));
    }
}
