package com.healthapp.service;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import com.healthapp.config.AppProperties;
import com.healthapp.dto.SlotDtos.SlotDayDto;
import com.healthapp.dto.SlotDtos.SlotDto;
import com.healthapp.entity.SlotTemplate;
import com.healthapp.entity.SlotUsage;
import com.healthapp.exception.BusinessRuleException;
import com.healthapp.repository.SlotBlackoutRepository;
import com.healthapp.repository.SlotTemplateRepository;
import com.healthapp.repository.SlotUsageRepository;
import com.healthapp.util.SlotCalendar;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SlotService {

    /** A slot id as issued by {@link #days}: "{yyyy-MM-dd}_{templateId|express}". */
    private static final Pattern SLOT_ID = Pattern.compile("(\\d{4}-\\d{2}-\\d{2})_([a-z0-9-]{1,40})");
    private static final String UNAVAILABLE = "That slot is no longer available. Please pick another time.";

    /** A reserved place: the slot as shown to the customer, plus where it is counted in slot_usage. */
    public record Reservation(SlotDto slot, LocalDate date, String key, LocalDateTime start) {}

    private final SlotTemplateRepository templates;
    private final SlotBlackoutRepository blackouts;
    private final SlotUsageRepository usage;
    private final AppProperties.Slots rules;
    private final Clock clock;

    SlotService(SlotTemplateRepository templates, SlotBlackoutRepository blackouts, SlotUsageRepository usage,
                AppProperties props, Clock clock) {
        this.templates = templates;
        this.blackouts = blackouts;
        this.usage = usage;
        this.rules = props.slots();
        this.clock = clock;
    }

    /** Bookable slots for the next {@code days} days (today first), in the configured local time zone. */
    @Transactional(readOnly = true)
    public List<SlotDayDto> days(String mode, String city, int days) {
        LocalDateTime now = LocalDateTime.now(clock.withZone(rules.zone()));
        int count = Math.min(days, rules.maxDays());
        LocalDate from = now.toLocalDate();
        LocalDate to = from.plusDays(count - 1L);
        Map<SlotUsage.Key, Integer> booked = usage.findBetween(from, to).stream()
            .collect(Collectors.toMap(SlotUsage::getId, SlotUsage::getBookedCount));
        SlotCalendar.Data data = new SlotCalendar.Data(
            templates.findByModeAndActiveTrueOrderByStartTime(mode), blackouts.findByDateBetween(from, to), booked);
        return SlotCalendar.build(now, mode, city, count, data, rules);
    }

    /**
     * Reserves one place in a slot currently offered for this mode and city (call inside the booking transaction).
     * Throws 409 SLOT_UNAVAILABLE if the slot isn't offered (past, too soon, blacked out, unknown) or SLOT_FULL.
     */
    @Transactional
    public Reservation reserve(String slotId, String mode, String city) {
        Matcher m = SLOT_ID.matcher(slotId == null ? "" : slotId);
        if (!m.matches()) throw BusinessRuleException.conflict("SLOT_UNAVAILABLE", UNAVAILABLE);
        LocalDate date;
        try {
            date = LocalDate.parse(m.group(1));
        } catch (java.time.format.DateTimeParseException e) {
            throw BusinessRuleException.conflict("SLOT_UNAVAILABLE", UNAVAILABLE);
        }
        String key = m.group(2);
        LocalDateTime now = LocalDateTime.now(clock.withZone(rules.zone()));
        long offset = java.time.temporal.ChronoUnit.DAYS.between(now.toLocalDate(), date);
        if (offset < 0 || offset >= rules.maxDays()) throw BusinessRuleException.conflict("SLOT_UNAVAILABLE", UNAVAILABLE);

        SlotDto slot = days(mode, city, (int) offset + 1).get((int) offset).slots().stream()
            .filter(s -> s.id().equals(slotId))
            .findFirst()
            .orElseThrow(() -> BusinessRuleException.conflict("SLOT_UNAVAILABLE", UNAVAILABLE));
        int capacity = SlotCalendar.EXPRESS.equals(key)
            ? rules.expressCapacity()
            : templates.findById(key).map(SlotTemplate::getCapacity).orElse(0);
        if (slot.available() <= 0 || capacity <= 0 || usage.takeOne(date, key, capacity) == 0) {
            throw BusinessRuleException.conflict("SLOT_FULL", "That slot was just taken. Please pick another time.");
        }
        LocalDateTime start = date.atTime(java.time.LocalTime.parse(slot.start()));
        return new Reservation(slot, date, key, start);
    }

    /** Gives a place back (cancel / reschedule). */
    @Transactional
    public void release(LocalDate date, String key) {
        usage.releaseOne(date, key);
    }

    /** Current local time in the slot time zone. */
    public LocalDateTime now() {
        return LocalDateTime.now(clock.withZone(rules.zone()));
    }
}
