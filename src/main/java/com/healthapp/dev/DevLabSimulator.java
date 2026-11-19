package com.healthapp.dev;

import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;

import com.healthapp.config.AppProperties;
import com.healthapp.dto.ReportDtos.NewSection;
import com.healthapp.dto.ReportDtos.ReportFile;
import com.healthapp.dto.ReportDtos.ReportUpload;
import com.healthapp.entity.Booking;
import com.healthapp.entity.BookingLine;
import com.healthapp.entity.BookingPatient;
import com.healthapp.exception.NotFoundException;
import com.healthapp.repository.BookingRepository;
import com.healthapp.service.BookingWorkflow;
import com.healthapp.service.CatalogService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * DEV ONLY: plays the eMedic and the lab. Every booking between assigned and processing that hasn't changed for a
 * lab step moves forward one step; at processing, a demo report (made-up values plus a simple PDF of them) is
 * published for each person, which makes the booking report-ready. The slot time is ignored. Scheduled by {@link DevLabJob} when DEV_SIMULATE_LAB=true.
 */
@Service
public class DevLabSimulator {

    private static final List<String> MOVING = List.of("assigned", "en-route", "collected", BookingWorkflow.PROCESSING);

    private final BookingRepository bookings;
    private final BookingWorkflow workflow;
    private final CatalogService catalog;
    private final Duration step;
    private final Random random = new Random();

    DevLabSimulator(BookingRepository bookings, BookingWorkflow workflow, CatalogService catalog, AppProperties props) {
        this.bookings = bookings;
        this.workflow = workflow;
        this.catalog = catalog;
        this.step = props.dev().labStep();
    }

    @Transactional
    public int advanceDue(Instant now) {
        List<Booking> due = bookings.findByStatusInAndUpdatedAtBefore(MOVING, now.minus(step));
        for (Booking b : due) {
            if (!BookingWorkflow.PROCESSING.equals(b.getStatus())) {
                workflow.advance(b, "system", now);
                continue;
            }
            for (BookingPatient p : b.getPatients()) {
                List<NewSection> sections = DemoLabPanel.sections(systemsBookedFor(b, p), p.getGender(), random);
                byte[] pdf = DemoReportPdf.render(b.getCode(), p.getName(), p.getAge(), p.getGender(), DemoLabPanel.DOCTOR, sections);
                workflow.publishReport(b, p.getPatientId(), new ReportUpload(new ReportFile("demo-report.pdf", pdf), null,
                    DemoLabPanel.DOCTOR, sections, null, false), "system", now);
            }
        }
        return due.size();
    }

    /** Body systems covered by the tests this person had booked. */
    private Set<String> systemsBookedFor(Booking b, BookingPatient p) {
        Set<String> systems = new LinkedHashSet<>();
        for (BookingLine line : b.getLines()) {
            if (!line.getPatientIds().contains(p.getPatientId())) continue;
            try {
                systems.addAll(catalog.getById(line.getItemId()).systems());
            } catch (NotFoundException e) {
                // test withdrawn since booking: no systems to go on
            }
        }
        return systems;
    }
}
