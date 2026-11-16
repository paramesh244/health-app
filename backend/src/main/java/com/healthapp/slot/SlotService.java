package com.healthapp.slot;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import com.healthapp.config.AppProperties;
import com.healthapp.slot.SlotDtos.SlotDayDto;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SlotService {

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
}
