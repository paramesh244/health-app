package com.healthapp.entity;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** A lab report for one person in one booking. Patient fields are a snapshot from the booking. */
@Entity
@Table(name = "lab_report")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class LabReport {

    static final String DRAFT = "draft";
    public static final String PUBLISHED = "published";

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

    public LabReport(String code, Instant now) {
        this.code = code;
        this.status = DRAFT;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public boolean isPublished() {
        return PUBLISHED.equals(status);
    }
}
