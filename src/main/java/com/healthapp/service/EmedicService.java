package com.healthapp.service;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import com.healthapp.dto.ReportDtos.AdminReportDto;
import com.healthapp.dto.ReportDtos.ReportUpload;
import com.healthapp.dto.StaffBookingDtos.StaffBookingView;
import com.healthapp.entity.Booking;
import com.healthapp.entity.StaffAccount;
import com.healthapp.exception.BusinessRuleException;
import com.healthapp.exception.NotFoundException;
import com.healthapp.repository.BookingRepository;
import com.healthapp.repository.EmedicRepository;
import com.healthapp.repository.StaffAccountRepository;
import com.healthapp.util.CurrentStaff;
import java.time.Clock;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * What an eMedic does from their phone: see the bookings assigned to them, mark "on the way" and "sample collected",
 * and upload report PDFs. Other bookings are "not found". The account is re-checked on every call, so disabling an
 * eMedic takes effect at once.
 */
@Service
@RequiredArgsConstructor
public class EmedicService {

    public static final String EMEDIC = "emedic";
    private static final List<String> OPEN = List.of("assigned", "en-route", "collected");
    /** The eMedic's part of the flow; processing and reports-ready belong to the lab. */
    private static final Set<String> CAN_ADVANCE = Set.of("assigned", "en-route");

    private final StaffAccountRepository accounts;
    private final EmedicRepository emedics;
    private final BookingRepository bookings;
    private final AdminBookingService staffView;
    private final BookingWorkflow workflow;
    private final Clock clock;

    /** Open jobs (assigned, on the way, collected), or every booking on {@code date}. Earliest slot first. */
    @Transactional(readOnly = true)
    public List<StaffBookingView> bookings(CurrentStaff me, LocalDate date) {
        UUID emedicId = emedicId(me);
        List<Booking> found = date == null ? bookings.findForEmedic(emedicId, OPEN) : bookings.findForEmedicOn(emedicId, date);
        return found.stream().map(staffView::view).toList();
    }

    @Transactional(readOnly = true)
    public StaffBookingView booking(CurrentStaff me, String code) {
        return staffView.view(own(me, code));
    }

    /** assigned → en-route → collected. */
    @Transactional
    public StaffBookingView advance(CurrentStaff me, String code) {
        Booking b = own(me, code);
        if (!CAN_ADVANCE.contains(b.getStatus())) {
            throw BusinessRuleException.conflict("BOOKING_LOCKED", "Nothing more to do here: this booking is " + b.getStatus() + ".");
        }
        workflow.advance(b, EMEDIC, clock.instant());
        return staffView.view(b);
    }

    @Transactional
    public AdminReportDto uploadReport(CurrentStaff me, String code, UUID patientId, ReportUpload upload) {
        return staffView.uploadReport(own(me, code), patientId, upload, EMEDIC);
    }

    private Booking own(CurrentStaff me, String code) {
        UUID emedicId = emedicId(me);
        Booking b = bookings.findByCode(code).orElseThrow(() -> NotFoundException.of("Booking", code));
        if (b.getEmedic() == null || !b.getEmedic().getId().equals(emedicId)) throw NotFoundException.of("Booking", code);
        return b;
    }

    private UUID emedicId(CurrentStaff me) {
        StaffAccount a = accounts.findById(me.id()).filter(StaffAccount::isActive).filter(x -> x.getEmedicId() != null)
            .orElseThrow(() -> new BusinessRuleException(HttpStatus.FORBIDDEN, "ACCOUNT_DISABLED", "This account has been disabled."));
        emedics.findById(a.getEmedicId()).filter(e -> e.isActive())
            .orElseThrow(() -> new BusinessRuleException(HttpStatus.FORBIDDEN, "ACCOUNT_DISABLED", "This account has been disabled."));
        return a.getEmedicId();
    }
}
