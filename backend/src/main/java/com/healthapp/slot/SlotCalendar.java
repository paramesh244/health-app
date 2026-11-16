package com.healthapp.slot;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import com.healthapp.config.AppProperties;
import com.healthapp.slot.SlotDtos.SlotDayDto;
import com.healthapp.slot.SlotDtos.SlotDto;

/**
 * Pure slot-calendar rules (no I/O), so they can be unit-tested with any "now".
 * Mirrors the frontend mock: express window first, then templates by start time.
 */
final class SlotCalendar {

    static final String EXPRESS = "express";
    private static final DateTimeFormatter HH_MM = DateTimeFormatter.ofPattern("HH:mm");

    private SlotCalendar() {}

    /** Inputs already loaded from the database for the requested range. */
    record Data(List<SlotTemplate> templates, List<SlotBlackout> blackouts, Map<SlotUsage.Key, Integer> booked) {}

    static List<SlotDayDto> build(LocalDateTime now, String mode, String city, int days, Data data, AppProperties.Slots rules) {
        LocalDate today = now.toLocalDate();
        LocalDateTime earliest = now.plus(rules.minLead());
        List<SlotDayDto> result = new ArrayList<>(days);
        for (int d = 0; d < days; d++) {
            LocalDate date = today.plusDays(d);
            List<SlotDto> slots = new ArrayList<>();
            if (!isBlackedOut(date, mode, city, data.blackouts())) {
                if (d == 0 && "home".equals(mode)) expressSlot(now, data, rules).ifPresent(slots::add);
                int weekdayBit = 1 << (date.getDayOfWeek().getValue() - 1);
                for (SlotTemplate t : data.templates()) {
                    if ((t.getWeekdays() & weekdayBit) == 0) continue;
                    if (t.getCitySlug() != null && !t.getCitySlug().equals(city)) continue;
                    if (date.atTime(t.getStartTime()).isBefore(earliest)) continue;
                    int left = t.getCapacity() - data.booked().getOrDefault(new SlotUsage.Key(date, t.getId()), 0);
                    slots.add(new SlotDto(date + "_" + t.getId(), date.toString(), HH_MM.format(t.getStartTime()),
                        HH_MM.format(t.getEndTime()), period(t.getStartTime()), Math.max(0, left), null));
                }
            }
            result.add(new SlotDayDto(date.toString(), slots));
        }
        return result;
    }

    /** Same-day home visit 15–60 minutes from now, offered during express hours. */
    private static java.util.Optional<SlotDto> expressSlot(LocalDateTime now, Data data, AppProperties.Slots rules) {
        if (now.getHour() < rules.expressFromHour() || now.getHour() >= rules.expressToHour()) return java.util.Optional.empty();
        LocalTime start = now.toLocalTime().plusMinutes(15).withSecond(0).withNano(0);
        LocalTime end = now.toLocalTime().plusMinutes(60).withSecond(0).withNano(0);
        LocalDate date = now.toLocalDate();
        int left = rules.expressCapacity() - data.booked().getOrDefault(new SlotUsage.Key(date, EXPRESS), 0);
        return java.util.Optional.of(new SlotDto(date + "_" + EXPRESS, date.toString(), HH_MM.format(start), HH_MM.format(end),
            period(start), Math.max(0, left), true));
    }

    static boolean isBlackedOut(LocalDate date, String mode, String city, List<SlotBlackout> blackouts) {
        return blackouts.stream().anyMatch(b -> b.getDate().equals(date)
            && (b.getMode() == null || b.getMode().equals(mode))
            && (b.getCitySlug() == null || b.getCitySlug().equals(city)));
    }

    /** Morning before 12:00, Afternoon before 16:00, else Evening — as in the frontend. */
    static String period(LocalTime start) {
        int h = start.getHour();
        return h < 12 ? "Morning" : h < 16 ? "Afternoon" : "Evening";
    }
}
