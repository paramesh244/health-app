package com.healthapp.controller;

import com.healthapp.service.ReportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Admins (ADMIN, SUPER_ADMIN): read any report's PDF. Uploads go through /api/admin/bookings/{code}/reports. */
@Tag(name = "Admin · Reports")
@RestController
@RequestMapping("/api/admin/reports")
@RequiredArgsConstructor
public class AdminReportController {

    private final ReportService reports;

    @Operation(summary = "Any report's PDF (drafts included)")
    @GetMapping("/{code}/file")
    public ResponseEntity<Resource> file(@PathVariable String code, @RequestParam(defaultValue = "false") boolean download) {
        return ReportController.pdf(reports.fileForStaff(code), download);
    }
}
