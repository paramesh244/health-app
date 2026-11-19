package com.healthapp.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.healthapp.entity.LabReport;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface LabReportRepository extends JpaRepository<LabReport, UUID> {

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
