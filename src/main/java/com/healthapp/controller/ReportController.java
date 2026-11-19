package com.healthapp.controller;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;

import com.healthapp.dto.ReportDtos.FileDownload;
import com.healthapp.dto.ReportDtos.LabReportDto;
import com.healthapp.service.ReportService;
import com.healthapp.util.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Reports", description = "The signed-in user's published lab reports")
@RestController
@RequestMapping("/api/me/reports")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reports;

    @Operation(summary = "Published reports, newest first. Each parameter carries a computed flag: low, normal or high")
    @GetMapping
    public List<LabReportDto> list(@AuthenticationPrincipal Jwt jwt, @RequestParam(required = false) UUID patientId) {
        return reports.list(CurrentUser.id(jwt), patientId);
    }

    @GetMapping("/{code}")
    public LabReportDto get(@AuthenticationPrincipal Jwt jwt, @PathVariable String code) {
        return reports.get(CurrentUser.id(jwt), code);
    }

    @Operation(summary = "The report PDF. Shown inline unless download=true")
    @GetMapping("/{code}/file")
    public ResponseEntity<Resource> file(@AuthenticationPrincipal Jwt jwt, @PathVariable String code,
                                         @RequestParam(defaultValue = "false") boolean download) {
        return pdf(reports.file(CurrentUser.id(jwt), code), download);
    }

    /** Streams a stored PDF. Private and never cached: reports are medical records. */
    static ResponseEntity<Resource> pdf(FileDownload f, boolean download) {
        ContentDisposition disposition = (download ? ContentDisposition.attachment() : ContentDisposition.inline())
            .filename(f.name(), StandardCharsets.UTF_8).build();
        return ResponseEntity.ok()
            .contentType(MediaType.APPLICATION_PDF)
            .contentLength(f.size())
            .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
            .header(HttpHeaders.CACHE_CONTROL, "private, no-store")
            .header("X-Content-Type-Options", "nosniff")
            .body(f.resource());
    }
}
