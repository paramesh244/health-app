package com.healthapp.service;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import com.healthapp.config.AppProperties;
import com.healthapp.dto.ReportDtos.AdminReportDto;
import com.healthapp.dto.ReportDtos.FileDownload;
import com.healthapp.dto.ReportDtos.LabReportDto;
import com.healthapp.dto.ReportDtos.NewParameter;
import com.healthapp.dto.ReportDtos.NewSection;
import com.healthapp.dto.ReportDtos.PublishedReport;
import com.healthapp.dto.ReportDtos.ReportFile;
import com.healthapp.dto.ReportDtos.ReportSubject;
import com.healthapp.dto.ReportDtos.ReportUpload;
import com.healthapp.dto.ReportDtos;
import com.healthapp.entity.LabReport;
import com.healthapp.entity.ReportParameter;
import com.healthapp.exception.BusinessRuleException;
import com.healthapp.exception.NotFoundException;
import com.healthapp.repository.LabReportRepository;
import com.healthapp.util.PublicCode;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Lab reports. The uploaded PDF is the official report; result values are optional and power the in-app results
 * view. Customers read only their own published reports. Reports are written through the booking workflow (lab
 * team uploads, dev lab simulator), which also moves the booking to report-ready.
 */
@Service
public class ReportService {

    static final int MAX_PARAMETERS = 300;
    private static final byte[] PDF_MAGIC = "%PDF-".getBytes(StandardCharsets.US_ASCII);

    private final LabReportRepository reports;
    private final ReportFileStore files;
    private final Clock clock;
    private final long maxSize;

    ReportService(LabReportRepository reports, ReportFileStore files, AppProperties props, Clock clock) {
        this.reports = reports;
        this.files = files;
        this.clock = clock;
        this.maxSize = props.reports().maxSize().toBytes();
    }

    // ---- customer ----

    /** The user's published reports, newest first; optionally only one family member's. */
    @Transactional(readOnly = true)
    public List<LabReportDto> list(UUID userId, UUID patientId) {
        List<LabReport> found = patientId == null
            ? reports.findByUserIdAndStatusOrderByReportedAtDesc(userId, LabReport.PUBLISHED)
            : reports.findByUserIdAndPatientIdAndStatusOrderByReportedAtDesc(userId, patientId, LabReport.PUBLISHED);
        return found.stream().map(LabReportDto::from).toList();
    }

    /** One published report of the user's; drafts and other people's reports are "not found". */
    @Transactional(readOnly = true)
    public LabReportDto get(UUID userId, String code) {
        return LabReportDto.from(owned(userId, code));
    }

    /** The PDF of one of the user's published reports. */
    @Transactional(readOnly = true)
    public FileDownload file(UUID userId, String code) {
        return download(owned(userId, code));
    }

    // ---- lab team ----

    /** Every report of a booking, drafts included. */
    @Transactional(readOnly = true)
    public List<AdminReportDto> forBooking(UUID bookingId) {
        return reports.findByBookingId(bookingId).stream().map(AdminReportDto::from).toList();
    }

    /** The PDF of any report (lab team). */
    @Transactional(readOnly = true)
    public FileDownload fileForStaff(String code) {
        return download(reports.findByCode(code).orElseThrow(() -> NotFoundException.of("Report", code)));
    }

    // ---- booking side ----

    /** Codes of the published reports per booking (for Booking.reportIds). */
    @Transactional(readOnly = true)
    public Map<UUID, List<String>> publishedCodes(Collection<UUID> bookingIds) {
        Map<UUID, List<String>> byBooking = new LinkedHashMap<>();
        if (bookingIds.isEmpty()) return byBooking;
        for (Object[] row : reports.publishedCodes(bookingIds)) {
            byBooking.computeIfAbsent((UUID) row[0], k -> new ArrayList<>()).add((String) row[1]);
        }
        return byBooking;
    }

    @Transactional(readOnly = true)
    public long publishedCount(UUID bookingId) {
        return reports.countByBookingIdAndStatus(bookingId, LabReport.PUBLISHED);
    }

    /**
     * Publishes the report for one person in a booking: stores the PDF and, if given, the result values. A draft for
     * the same person is replaced; a published one only with {@code upload.replace()} (a corrected report). The file
     * is removed again if the transaction rolls back, and a replaced file is removed once the change is committed.
     */
    @Transactional
    public PublishedReport publish(ReportSubject subject, String defaultTitle, Instant collectedAt, ReportUpload upload) {
        validateFile(upload.file());
        if (upload.sections() != null) validateSections(upload.sections());
        LabReport r = reports.findByBookingIdAndPatientId(subject.bookingId(), subject.patientId()).orElse(null);
        if (r != null && r.isPublished() && !upload.replace()) {
            throw BusinessRuleException.conflict("REPORT_PUBLISHED",
                "A report for " + subject.patientName() + " is already published. Upload with replace=true to correct it.");
        }
        Instant now = clock.instant();
        boolean replacing = r != null && r.isPublished();
        if (r == null) r = new LabReport(PublicCode.generate("RP", reports::existsByCode), now);

        r.setBookingId(subject.bookingId());
        r.setBookingCode(subject.bookingCode());
        r.setUserId(subject.userId());
        r.setPatientId(subject.patientId());
        r.setPatientName(subject.patientName());
        r.setPatientAge(subject.patientAge());
        r.setPatientGender(subject.patientGender());
        if (!blank(upload.title())) r.setTitle(upload.title().trim());
        else if (r.getTitle() == null) r.setTitle(defaultTitle);
        if (!blank(upload.doctor())) r.setDoctor(upload.doctor().trim());
        r.setCollectedAt(collectedAt);
        if (upload.sections() != null) {
            r.getParameters().clear();
            int position = 0;
            for (NewSection s : upload.sections()) {
                for (NewParameter p : s.parameters()) {
                    r.getParameters().add(new ReportParameter(r, s.name().trim(), position++, p.name().trim(), p.value(), p.unit().trim(),
                        p.low(), p.high(), blank(p.note()) ? null : p.note().trim()));
                }
            }
        }

        String oldKey = r.getFileKey();
        String newKey = subject.bookingCode() + "/" + r.getCode() + "-" + PublicCode.generate("", k -> false).toLowerCase() + ".pdf";
        files.put(newKey, upload.file().content());
        cleanUpAfterTransaction(newKey, oldKey);
        r.setFileKey(newKey);
        r.setFileName(fileName(upload.file().originalName()));
        r.setFileSize((long) upload.file().content().length);
        r.setUploadedBy(upload.uploadedBy());
        r.setUploadedAt(now);

        r.setStatus(LabReport.PUBLISHED);
        if (!replacing) r.setReportedAt(now);
        r.setUpdatedAt(now);
        LabReport saved = reports.save(r);
        return new PublishedReport(saved.getCode(), saved.getBookingId(), saved.getPatientId(), saved.getReportedAt());
    }

    private LabReport owned(UUID userId, String code) {
        return reports.findByCodeAndUserIdAndStatus(code, userId, LabReport.PUBLISHED)
            .orElseThrow(() -> NotFoundException.of("Report", code));
    }

    private FileDownload download(LabReport r) {
        if (r.getFileKey() == null) throw new NotFoundException("This report has no PDF yet");
        return new FileDownload(files.get(r.getFileKey()), ReportDtos.downloadName(r), r.getFileSize());
    }

    /** Rolled back → the new file goes; committed → the file it replaced goes. */
    private void cleanUpAfterTransaction(String newKey, String oldKey) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) return;
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status != STATUS_COMMITTED) files.delete(newKey);
                else if (oldKey != null && !oldKey.equals(newKey)) files.delete(oldKey);
            }
        });
    }

    private void validateFile(ReportFile file) {
        if (file == null || file.content() == null || file.content().length == 0) {
            throw BusinessRuleException.unprocessable("Attach the report PDF.");
        }
        if (file.content().length > maxSize) {
            throw new BusinessRuleException(HttpStatus.CONTENT_TOO_LARGE, "FILE_TOO_LARGE",
                "The PDF is too large. The limit is " + (maxSize / (1024 * 1024)) + " MB.");
        }
        byte[] c = file.content();
        if (c.length < PDF_MAGIC.length || !Arrays.equals(Arrays.copyOf(c, PDF_MAGIC.length), PDF_MAGIC)) {
            throw new BusinessRuleException(HttpStatus.UNPROCESSABLE_CONTENT, "NOT_A_PDF", "The report must be a PDF file.");
        }
    }

    private static void validateSections(List<NewSection> sections) {
        Set<String> names = new HashSet<>();
        int count = 0;
        for (NewSection s : sections) {
            if (s == null || blank(s.name())) throw BusinessRuleException.unprocessable("Every section needs a name.");
            if (!names.add(s.name().trim())) throw BusinessRuleException.unprocessable("Section \"" + s.name() + "\" appears twice.");
            if (s.parameters() == null || s.parameters().isEmpty()) {
                throw BusinessRuleException.unprocessable("Section \"" + s.name() + "\" has no results.");
            }
            for (NewParameter p : s.parameters()) {
                count++;
                if (p == null || blank(p.name()) || p.unit() == null || p.value() == null || p.low() == null || p.high() == null) {
                    throw BusinessRuleException.unprocessable("Every result in \"" + s.name() + "\" needs a name, value, unit and range.");
                }
                if (p.low().compareTo(p.high()) > 0) {
                    throw BusinessRuleException.unprocessable(p.name() + ": the range low must not be above the high.");
                }
            }
        }
        if (count > MAX_PARAMETERS) throw BusinessRuleException.unprocessable("A report can have at most " + MAX_PARAMETERS + " results.");
    }

    /** Keeps just the file's own name (no folders), trimmed to fit. */
    private static String fileName(String original) {
        if (blank(original)) return "report.pdf";
        String name = original.replace('\\', '/');
        name = name.substring(name.lastIndexOf('/') + 1).replaceAll("[\\p{Cntrl}]", "").trim();
        if (name.isEmpty()) return "report.pdf";
        return name.length() > 200 ? name.substring(name.length() - 200) : name;
    }

    private static boolean blank(String s) {
        return s == null || s.isBlank();
    }
}
