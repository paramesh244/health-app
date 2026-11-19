package com.healthapp.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.healthapp.entity.LabReport;
import com.healthapp.entity.ReportParameter;

/** JSON shapes mirroring LabReport in frontend/src/app/core/models/report.model.ts, plus the inputs for publishing. */
public final class ReportDtos {

    private ReportDtos() {}

    /**
     * {@code document}: the uploaded PDF (download it from /api/me/reports/{id}/file). {@code sections} may be empty
     * when the lab only uploaded the PDF; {@code doctor} may be missing (the signature is on the PDF).
     */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record LabReportDto(
        String id,
        String bookingId,
        String patientId,
        String patientName,
        int patientAge,
        String patientGender,
        String title,
        String collectedAt,
        String reportedAt,
        String doctor,
        List<SectionDto> sections,
        DocumentDto document) {

        public static LabReportDto from(LabReport r) {
            Map<String, List<ParameterDto>> sections = new LinkedHashMap<>();
            for (ReportParameter p : r.getParameters()) {
                sections.computeIfAbsent(p.getSection(), k -> new ArrayList<>()).add(ParameterDto.from(p));
            }
            return new LabReportDto(
                r.getCode(),
                r.getBookingCode(),
                r.getPatientId().toString(),
                r.getPatientName(),
                r.getPatientAge(),
                r.getPatientGender(),
                r.getTitle(),
                r.getCollectedAt().toString(),
                r.getReportedAt() == null ? null : r.getReportedAt().toString(),
                r.getDoctor(),
                sections.entrySet().stream().map(e -> new SectionDto(e.getKey(), e.getValue())).toList(),
                r.getFileKey() == null ? null
                    : new DocumentDto(downloadName(r), r.getFileSize(), r.getUploadedAt() == null ? null : r.getUploadedAt().toString()));
        }
    }

    /** The report PDF as the customer sees it. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record DocumentDto(String name, long size, String uploadedAt) {}

    /** File name offered on download, e.g. RP4K9T2M-Neha-Iyer.pdf. */
    public static String downloadName(LabReport r) {
        String who = r.getPatientName() == null ? "" : r.getPatientName().replaceAll("[^A-Za-z0-9]+", "-").replaceAll("^-|-$", "");
        return r.getCode() + (who.isEmpty() ? "" : "-" + who) + ".pdf";
    }

    /** A stored PDF ready to stream. */
    public record FileDownload(org.springframework.core.io.Resource resource, String name, long size) {}

    /** What the lab team sees for a report (drafts included). */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record AdminReportDto(String id, String patientId, String patientName, String status, String title, String doctor,
                                 String fileName, Long fileSize, String uploadedAt, String uploadedBy, int resultCount,
                                 String reportedAt) {
        public static AdminReportDto from(LabReport r) {
            return new AdminReportDto(r.getCode(), r.getPatientId().toString(), r.getPatientName(), r.getStatus(), r.getTitle(),
                r.getDoctor(), r.getFileName(), r.getFileSize(), r.getUploadedAt() == null ? null : r.getUploadedAt().toString(),
                r.getUploadedBy() == null ? null : r.getUploadedBy().toString(), r.getParameters().size(),
                r.getReportedAt() == null ? null : r.getReportedAt().toString());
        }
    }

    public record SectionDto(String name, List<ParameterDto> parameters) {}

    /** {@code flag} is computed here with the same rule as the frontend's flagOf(). */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record ParameterDto(String name, double value, String unit, double low, double high, String note, String flag) {

        public static ParameterDto from(ReportParameter p) {
            return new ParameterDto(p.getName(), p.getValue().doubleValue(), p.getUnit(), p.getLow().doubleValue(),
                p.getHigh().doubleValue(), p.getNote(), flagOf(p.getValue(), p.getLow(), p.getHigh()));
        }
    }

    /** low / normal / high: below the range, inside it (bounds included), or above it. */
    public static String flagOf(BigDecimal value, BigDecimal low, BigDecimal high) {
        if (value.compareTo(low) < 0) return "low";
        if (value.compareTo(high) > 0) return "high";
        return "normal";
    }

    // ---- inputs (from the booking workflow; the admin APIs in Phase 7 build the same) ----

    /** Who the report is for, copied from the booking. */
    public record ReportSubject(UUID bookingId, String bookingCode, UUID userId, UUID patientId, String patientName,
                                int patientAge, String patientGender) {}

    /** An uploaded PDF: the name it was uploaded with and its bytes. */
    public record ReportFile(String originalName, byte[] content) {}

    /**
     * A report upload. {@code title}/{@code doctor} are optional; {@code sections} are optional result values
     * (null keeps the values already on a replaced report). {@code replace} must be set to overwrite a published one.
     */
    public record ReportUpload(ReportFile file, String title, String doctor, List<NewSection> sections, UUID uploadedBy,
                               boolean replace) {}

    public record NewSection(String name, List<NewParameter> parameters) {}

    public record NewParameter(String name, BigDecimal value, String unit, BigDecimal low, BigDecimal high, String note) {}

    /** A published report, as the booking side needs it. */
    public record PublishedReport(String code, UUID bookingId, UUID patientId, Instant reportedAt) {}
}
