package com.healthapp.service;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import com.healthapp.dto.BookingDtos.BookingDto;
import com.healthapp.dto.PageDto;
import com.healthapp.dto.ReportDtos.AdminReportDto;
import com.healthapp.dto.ReportDtos.ReportUpload;
import com.healthapp.dto.StaffBookingDtos.BookingRow;
import com.healthapp.dto.StaffBookingDtos.CustomerRef;
import com.healthapp.dto.StaffBookingDtos.StaffBookingView;
import com.healthapp.entity.AppUser;
import com.healthapp.entity.Booking;
import com.healthapp.entity.Emedic;
import com.healthapp.exception.BusinessRuleException;
import com.healthapp.exception.NotFoundException;
import com.healthapp.repository.BookingRepository;
import com.healthapp.repository.EmedicRepository;
import com.healthapp.repository.UserRepository;
import com.healthapp.util.CurrentStaff;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** ADMIN: find bookings, assign eMedics, move bookings along, cancel, mark paid, upload reports. Every action is audited. */
@Service
@RequiredArgsConstructor
public class AdminBookingService {

    public static final String OPS = "ops";
    /** An eMedic can be (re)assigned until they are on the way. */
    private static final Set<String> ASSIGNABLE = Set.of(BookingService.BOOKED, BookingService.ASSIGNED);
    private static final Set<String> FINAL = Set.of(BookingWorkflow.REPORT_READY, BookingService.CANCELLED);

    private final BookingRepository bookings;
    private final UserRepository users;
    private final EmedicRepository emedics;
    private final BookingService customerView;
    private final BookingWorkflow workflow;
    private final ReportService reports;
    private final SlotService slots;
    private final AuditService audit;
    private final Clock clock;

    /** Filters are optional. {@code status=active} means anything not yet report-ready or cancelled. */
    @Transactional(readOnly = true)
    public PageDto<BookingRow> search(String status, LocalDate date, String city, String mode, UUID emedicId, String q, int page, int size) {
        boolean activeOnly = "active".equals(status);
        String code = q == null || q.isBlank() ? null : q.trim().toUpperCase(Locale.ROOT);
        String like = code == null ? null : "%" + q.trim().toLowerCase(Locale.ROOT) + "%";
        return PageDto.of(bookings.search(activeOnly || status == null || status.isBlank() ? null : status, activeOnly, date,
                blank(city), blank(mode), emedicId, code, like, PageRequest.of(page, size)),
            row -> BookingRow.from((Booking) row[0], (AppUser) row[1]));
    }

    @Transactional(readOnly = true)
    public StaffBookingView view(String code) {
        return view(load(code));
    }

    StaffBookingView view(Booking b) {
        AppUser u = users.findById(b.getUserId()).orElseThrow();
        return new StaffBookingView(customerView.dto(b), CustomerRef.from(u), reports.forBooking(b.getId()));
    }

    /** Home visits need an active eMedic serving the booking's city; lab visits are assigned to the centre (no eMedic). */
    @Transactional
    public StaffBookingView assign(CurrentStaff actor, String code, UUID emedicId) {
        Booking b = load(code);
        if (!ASSIGNABLE.contains(b.getStatus())) {
            throw BusinessRuleException.conflict("BOOKING_LOCKED", "Only booked or assigned bookings can be (re)assigned.");
        }
        Emedic e = null;
        if ("home".equals(b.getMode())) {
            if (emedicId == null) throw BusinessRuleException.unprocessable("Choose an eMedic for this home visit.");
            e = emedics.findById(emedicId).filter(Emedic::isActive)
                .orElseThrow(() -> BusinessRuleException.unprocessable("That eMedic doesn't exist or is inactive."));
            if (e.getCitySlug() != null && !e.getCitySlug().equals(b.getCitySlug())) {
                throw BusinessRuleException.unprocessable(e.getName() + " doesn't work in " + b.getCitySlug() + ".");
            }
        } else if (emedicId != null) {
            throw BusinessRuleException.unprocessable("Lab visits are handled by the centre; don't assign an eMedic.");
        }
        Map<String, Object> before = Map.of("status", b.getStatus(), "emedic", b.getEmedic() == null ? "" : b.getEmedic().getId().toString());
        if (BookingService.ASSIGNED.equals(b.getStatus()) && b.getEmedic() == e) return view(b);
        workflow.assign(b, e, OPS, clock.instant());
        audit.record(actor, "booking.assign", "booking", code, before, Map.of("status", b.getStatus(), "emedic", e == null ? "" : e.getId().toString()));
        return view(b);
    }

    /** One step: assigned → en-route → collected → processing. */
    @Transactional
    public StaffBookingView advance(CurrentStaff actor, String code) {
        Booking b = load(code);
        String from = b.getStatus();
        workflow.advance(b, OPS, clock.instant());
        audit.record(actor, "booking.advance", "booking", code, Map.of("status", from), Map.of("status", b.getStatus()));
        return view(b);
    }

    /** Staff can cancel until the report is out (e.g. a sample that couldn't be processed); the place in the slot is freed. */
    @Transactional
    public StaffBookingView cancel(CurrentStaff actor, String code, String reason) {
        Booking b = load(code);
        if (FINAL.contains(b.getStatus())) throw BusinessRuleException.conflict("BOOKING_LOCKED", "This booking is already " + b.getStatus() + ".");
        String from = b.getStatus();
        slots.release(b.getSlotDate(), b.getSlotKey());
        b.setStatus(BookingService.CANCELLED);
        b.setCancelReason(reason.trim());
        b.addEvent(BookingService.CANCELLED, "Cancelled by our team: " + reason.trim() + (b.isPaid() ? " · Refund in 5–7 days" : ""), OPS, clock.instant());
        audit.record(actor, "booking.cancel", "booking", code, Map.of("status", from), Map.of("status", b.getStatus(), "reason", reason.trim()));
        return view(b);
    }

    /** E.g. cash collected at the visit. */
    @Transactional
    public StaffBookingView markPaid(CurrentStaff actor, String code) {
        Booking b = load(code);
        if (BookingService.CANCELLED.equals(b.getStatus())) throw BusinessRuleException.conflict("BOOKING_LOCKED", "This booking is cancelled.");
        if (b.isPaid()) return view(b);
        Instant now = clock.instant();
        b.setPaid(true);
        b.addEvent(b.getStatus(), "Payment received", OPS, now);
        audit.record(actor, "booking.mark_paid", "booking", code, Map.of("paid", false), Map.of("paid", true));
        return view(b);
    }

    @Transactional
    public AdminReportDto uploadReport(CurrentStaff actor, String code, UUID patientId, ReportUpload upload) {
        Booking b = load(code);
        AdminReportDto r = uploadReport(b, patientId, upload, OPS);
        audit.record(actor, upload.replace() ? "report.replace" : "report.upload", "lab_report", r.id(), null, r);
        return r;
    }

    AdminReportDto uploadReport(Booking b, UUID patientId, ReportUpload upload, String eventActor) {
        String reportCode = workflow.publishReport(b, patientId, upload, eventActor, clock.instant()).code();
        return reports.forBooking(b.getId()).stream().filter(r -> r.id().equals(reportCode)).findFirst().orElseThrow();
    }

    Booking load(String code) {
        return bookings.findByCode(code).orElseThrow(() -> NotFoundException.of("Booking", code));
    }

    private static String blank(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
