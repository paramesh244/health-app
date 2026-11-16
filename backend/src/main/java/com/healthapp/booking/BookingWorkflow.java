package com.healthapp.booking;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

import com.healthapp.config.AppProperties;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Status changes after booking: booked → assigned → en-route → collected → processing → report-ready.
 * Used by the dev auto-assign job now, and by the ops/admin APIs in Phase 7.
 */
@Service
class BookingWorkflow {

    static final List<String> FLOW = List.of("booked", "assigned", "en-route", "collected", "processing", "report-ready");

    private final BookingRepository bookings;
    private final EmedicRepository emedics;
    private final Duration autoAssignDelay;

    BookingWorkflow(BookingRepository bookings, EmedicRepository emedics, AppProperties props) {
        this.bookings = bookings;
        this.emedics = emedics;
        this.autoAssignDelay = props.dev().autoAssignDelay();
    }

    /** Dev stand-in for the ops team: assigns every booking that has waited longer than the delay. */
    @Transactional
    public int autoAssignDue(Instant now) {
        List<Booking> due = bookings.findByStatusAndCreatedAtBefore(BookingService.BOOKED, now.minus(autoAssignDelay));
        List<Emedic> available = emedics.findByActiveTrue();
        for (Booking b : due) {
            Emedic emedic = "home".equals(b.getMode()) ? pick(available, b) : null;
            assign(b, emedic, "system", now);
        }
        return due.size();
    }

    /** Home visits get an eMedic; lab visits just notify the centre — same notes as the frontend mock. */
    void assign(Booking b, Emedic emedic, String actor, Instant now) {
        b.setStatus("assigned");
        b.setEmedic(emedic);
        b.addEvent("assigned", emedic != null ? emedic.getName() + " will collect your sample" : "The centre has your booking", actor, now);
    }

    /** Prefers eMedics working in the booking's city; spreads bookings across them deterministically. */
    private static Emedic pick(List<Emedic> available, Booking b) {
        List<Emedic> local = available.stream().filter(e -> e.getCitySlug() == null || e.getCitySlug().equals(b.getCitySlug())).toList();
        if (local.isEmpty()) return null;
        return local.get(Math.floorMod(b.getCode().hashCode(), local.size()));
    }
}
