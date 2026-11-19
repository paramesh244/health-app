package com.healthapp.report;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

/** A lab report for one person in one booking. Patient fields are a snapshot from the booking. */
@Entity
@Table(name = "lab_report")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class LabReport {

    static final String DRAFT = "draft";
    static final String PUBLISHED = "published";

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    private String code;
    private UUID bookingId;
    private String bookingCode;
    private UUID userId;
    private UUID patientId;
    private String patientName;
    private int patientAge;
    private String patientGender;
    private String title;
    private String doctor;
    private String status;
    private Instant collectedAt;
    private Instant reportedAt;
    /** The uploaded PDF (the official report). */
    private String fileKey;
    private String fileName;
    private Long fileSize;
    private UUID uploadedBy;
    private Instant uploadedAt;
    private Instant createdAt;
    private Instant updatedAt;

    @OneToMany(mappedBy = "report", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position")
    private List<ReportParameter> parameters = new ArrayList<>();

    LabReport(String code, Instant now) {
        this.code = code;
        this.status = DRAFT;
        this.createdAt = now;
        this.updatedAt = now;
    }

    boolean isPublished() {
        return PUBLISHED.equals(status);
    }
}

/** One measured value with its reference range. */
@Entity
@Table(name = "report_parameter")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class ReportParameter {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "report_id")
    private LabReport report;

    private String section;
    private int position;
    private String name;
    private BigDecimal value;
    private String unit;
    private BigDecimal low;
    private BigDecimal high;
    private String note;

    ReportParameter(LabReport report, String section, int position, String name, BigDecimal value, String unit,
                    BigDecimal low, BigDecimal high, String note) {
        this.report = report;
        this.section = section;
        this.position = position;
        this.name = name;
        this.value = value;
        this.unit = unit;
        this.low = low;
        this.high = high;
        this.note = note;
    }
}

interface LabReportRepository extends JpaRepository<LabReport, UUID> {

    List<LabReport> findByUserIdAndStatusOrderByReportedAtDesc(UUID userId, String status);

    List<LabReport> findByUserIdAndPatientIdAndStatusOrderByReportedAtDesc(UUID userId, UUID patientId, String status);

    Optional<LabReport> findByCodeAndUserIdAndStatus(String code, UUID userId, String status);

    Optional<LabReport> findByBookingIdAndPatientId(UUID bookingId, UUID patientId);

    Optional<LabReport> findByCode(String code);

    List<LabReport> findByBookingId(UUID bookingId);

    boolean existsByCode(String code);

    long countByBookingIdAndStatus(UUID bookingId, String status);

    /** [bookingId, code] pairs of the published reports of these bookings, oldest first. */
    @Query("select r.bookingId, r.code from LabReport r where r.bookingId in :bookingIds and r.status = 'published' order by r.reportedAt, r.code")
    List<Object[]> publishedCodes(Collection<UUID> bookingIds);
}
