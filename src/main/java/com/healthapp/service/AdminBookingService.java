package com.healthapp.service;

import java.time.Clock;
import java.util.List;
import java.util.UUID;

import com.healthapp.dto.BookingDtos.BookingDto;
import com.healthapp.dto.ReportDtos.AdminReportDto;
import com.healthapp.dto.ReportDtos.ReportUpload;
import com.healthapp.entity.Booking;
import com.healthapp.exception.NotFoundException;
import com.healthapp.repository.BookingRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** What the lab team (ADMIN/OPS) does to a booking: look it up, move it along, upload reports. */
@Service
@RequiredArgsConstructor
public class AdminBookingService {

    static final String OPS = "ops";

    private final BookingRepository bookings;
    private final BookingService customerView;
    private final BookingWorkflow workflow;
    private final ReportService reports;
    private final Clock clock;

    /** A booking as the customer sees it, plus every report on it (drafts included). */
    public record AdminBookingView(BookingDto booking, List<AdminReportDto> reports) {}

    @Transactional(readOnly = true)
    public AdminBookingView view(String code) {
        Booking b = load(code);
        return new AdminBookingView(customerView.dto(b), reports.forBooking(b.getId()));
    }

    /** One step: assigned → en-route → collected → processing. */
    @Transactional
    public BookingDto advance(String code) {
        Booking b = load(code);
        workflow.advance(b, OPS, clock.instant());
        return customerView.dto(b);
    }

    @Transactional
    public AdminReportDto uploadReport(String code, UUID patientId, ReportUpload upload) {
        Booking b = load(code);
        String reportCode = workflow.publishReport(b, patientId, upload, OPS, clock.instant()).code();
        return reports.forBooking(b.getId()).stream().filter(r -> r.id().equals(reportCode)).findFirst().orElseThrow();
    }

    private Booking load(String code) {
        return bookings.findByCode(code).orElseThrow(() -> NotFoundException.of("Booking", code));
    }
}
