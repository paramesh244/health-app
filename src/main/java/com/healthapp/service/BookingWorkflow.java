package com.healthapp.service;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import com.healthapp.config.AppProperties;
import com.healthapp.dto.ReportDtos.PublishedReport;
import com.healthapp.dto.ReportDtos.ReportSubject;
import com.healthapp.dto.ReportDtos.ReportUpload;
import com.healthapp.entity.Booking;
import com.healthapp.entity.BookingEvent;
import com.healthapp.entity.BookingLine;
import com.healthapp.entity.BookingPatient;
import com.healthapp.entity.Emedic;
import com.healthapp.exception.BusinessRuleException;
import com.healthapp.repository.BookingRepository;
import com.healthapp.repository.EmedicRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Status changes after booking: booked → assigned → en-route → collected → processing → report-ready.
 * Used by the lab-team admin APIs and the dev jobs. report-ready is never set directly: it follows
 * from publishing a report for every person in the booking.
 */
@Service
public class BookingWorkflow {

    static final List<String> FLOW = List.of("booked", "assigned", "en-route", "collected", "processing", "report-ready");
    public static final String PROCESSING = "processing";
    static final String REPORT_READY = "report-ready";

    private final BookingRepository bookings;
    private final EmedicRepository emedics;
    private final ReportService reports;
    private final Duration autoAssignDelay;

    BookingWorkflow(BookingRepository bookings, EmedicRepository emedics, ReportService reports, AppProperties props) {
        this.bookings = bookings;
        this.emedics = emedics;
        this.reports = reports;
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
    public void assign(Booking b, Emedic emedic, String actor, Instant now) {
        b.setStatus("assigned");
        b.setEmedic(emedic);
        b.addEvent("assigned", emedic != null ? emedic.getName() + " will collect your sample" : "The centre has your booking", actor, now);
    }

    /** One step along the flow, from assigned up to processing (report-ready comes from {@link #publishReport}). */
    public void advance(Booking b, String actor, Instant now) {
        int i = FLOW.indexOf(b.getStatus());
        if (i < FLOW.indexOf("assigned") || i >= FLOW.indexOf(PROCESSING)) {
            throw BusinessRuleException.conflict("BOOKING_LOCKED", "A " + b.getStatus() + " booking can't be moved forward.");
        }
        String next = FLOW.get(i + 1);
        if ("collected".equals(next) && b.getEmedic() != null) b.getEmedic().setCollections(b.getEmedic().getCollections() + 1);
        b.setStatus(next);
        b.addEvent(next, noteFor(next, b), actor, now);
    }

    /** Reports can be uploaded once the sample is collected (and corrected after the booking is report-ready). */
    static final Set<String> UPLOADABLE = Set.of("collected", PROCESSING, REPORT_READY);

    /**
     * Publishes one person's report (their PDF, plus result values if given). When everyone in the booking has a
     * published report, the booking becomes report-ready. The default title lists the tests booked for that person.
     */
    public PublishedReport publishReport(Booking b, UUID patientId, ReportUpload upload, String actor, Instant now) {
        if (!UPLOADABLE.contains(b.getStatus())) {
            throw BusinessRuleException.conflict("SAMPLE_NOT_COLLECTED", "Reports can be uploaded once the sample is collected.");
        }
        BookingPatient person = b.getPatients().stream().filter(p -> p.getPatientId().equals(patientId)).findFirst()
            .orElseThrow(() -> BusinessRuleException.unprocessable("That person is not part of booking " + b.getCode() + "."));
        String title = String.join(" + ", b.getLines().stream().filter(l -> l.getPatientIds().contains(patientId)).map(BookingLine::getName).toList());
        Instant collectedAt = b.getEvents().stream().filter(e -> "collected".equals(e.getStatus())).map(BookingEvent::getAt)
            .reduce((first, second) -> second).orElse(now);

        PublishedReport published = reports.publish(
            new ReportSubject(b.getId(), b.getCode(), b.getUserId(), patientId, person.getName(), person.getAge(), person.getGender()),
            title.isBlank() ? "Lab report" : title, collectedAt, upload);

        int people = b.getPatients().size();
        if (!REPORT_READY.equals(b.getStatus()) && reports.publishedCount(b.getId()) >= people) {
            b.setStatus(REPORT_READY);
            b.addEvent(REPORT_READY, people == 1 ? "Your report is ready" : "All " + people + " reports are ready", actor, now);
        }
        return published;
    }

    private static String noteFor(String status, Booking b) {
        boolean home = "home".equals(b.getMode());
        String centre = b.getCentre() != null ? b.getCentre().name() : "the centre";
        return switch (status) {
            case "en-route" -> home ? (b.getEmedic() != null ? b.getEmedic().getName() + " is on the way" : "Your eMedic is on the way")
                : "Checked in at " + centre;
            case "collected" -> home ? "Sample collected" : "Sample collected at " + centre;
            case PROCESSING -> "Sample received at lab";
            default -> null;
        };
    }

    /** Prefers eMedics working in the booking's city; spreads bookings across them deterministically. */
    private static Emedic pick(List<Emedic> available, Booking b) {
        List<Emedic> local = available.stream().filter(e -> e.getCitySlug() == null || e.getCitySlug().equals(b.getCitySlug())).toList();
        if (local.isEmpty()) return null;
        return local.get(Math.floorMod(b.getCode().hashCode(), local.size()));
    }
}
