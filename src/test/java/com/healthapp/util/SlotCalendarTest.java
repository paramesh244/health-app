package com.healthapp.util;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;

import com.healthapp.config.AppProperties;
import com.healthapp.dto.SlotDtos.SlotDayDto;
import com.healthapp.dto.SlotDtos.SlotDto;
import com.healthapp.entity.SlotBlackout;
import com.healthapp.entity.SlotTemplate;
import com.healthapp.entity.SlotUsage;
import org.junit.jupiter.api.Test;

class SlotCalendarTest {

    private static final AppProperties.Slots RULES = new AppProperties.Slots(ZoneId.of("Asia/Kolkata"), Duration.ofMinutes(60), 14, 4, "6-20");
    // 2026-11-12 is a Thursday
    private static final LocalDate THU = LocalDate.of(2026, 11, 12);

    private static SlotTemplate home(int hour) {
        return new SlotTemplate("home-%02d00".formatted(hour), "home", null, 127, LocalTime.of(hour, 0), LocalTime.of(hour + 1, 0), 5);
    }

    private static List<SlotDayDto> build(LocalDateTime now, String mode, List<SlotTemplate> templates,
                                          List<SlotBlackout> blackouts, Map<SlotUsage.Key, Integer> booked) {
        return SlotCalendar.build(now, mode, "bengaluru", 3, new SlotCalendar.Data(templates, blackouts, booked), RULES);
    }

    private static List<String> starts(SlotDayDto day) {
        return day.slots().stream().filter(s -> s.express() == null).map(SlotDto::start).toList();
    }

    @Test
    void todaySkipsSlotsInsideTheLeadTimeAndAddsExpressFirst() {
        List<SlotDayDto> days = build(THU.atTime(10, 20), "home", List.of(home(7), home(11), home(12), home(17)), List.of(), Map.of());
        assertThat(days).extracting(SlotDayDto::date).containsExactly("2026-11-12", "2026-11-13", "2026-11-14");
        SlotDto express = days.get(0).slots().get(0);
        assertThat(express.express()).isTrue();
        assertThat(express.id()).isEqualTo("2026-11-12_express");
        assertThat(express.start()).isEqualTo("10:35");
        assertThat(express.end()).isEqualTo("11:20");
        assertThat(express.available()).isEqualTo(4);
        assertThat(starts(days.get(0))).containsExactly("12:00", "17:00"); // 07:00 past, 11:00 within 60 min
        assertThat(starts(days.get(1))).containsExactly("07:00", "11:00", "12:00", "17:00");
        assertThat(days.get(1).slots()).noneMatch(s -> Boolean.TRUE.equals(s.express()));
    }

    @Test
    void expressOnlyForHomeVisitsDuringExpressHours() {
        assertThat(build(THU.atTime(20, 0), "home", List.of(), List.of(), Map.of()).get(0).slots()).isEmpty();
        assertThat(build(THU.atTime(5, 59), "home", List.of(), List.of(), Map.of()).get(0).slots()).isEmpty();
        assertThat(build(THU.atTime(19, 59), "home", List.of(), List.of(), Map.of()).get(0).slots()).hasSize(1);
        assertThat(build(THU.atTime(10, 0), "lab", List.of(), List.of(), Map.of()).get(0).slots()).isEmpty();
    }

    @Test
    void bookingsReduceAvailabilityButNeverBelowZero() {
        LocalDate fri = THU.plusDays(1);
        Map<SlotUsage.Key, Integer> booked = Map.of(
            new SlotUsage.Key(fri, "home-0700"), 3,
            new SlotUsage.Key(fri, "home-1100"), 9,
            new SlotUsage.Key(THU, SlotCalendar.EXPRESS), 4);
        List<SlotDayDto> days = build(THU.atTime(8, 0), "home", List.of(home(7), home(11)), List.of(), booked);
        assertThat(days.get(0).slots().get(0).available()).isZero(); // express sold out
        assertThat(days.get(1).slots()).extracting(SlotDto::available).containsExactly(2, 0);
    }

    @Test
    void respectsWeekdaysCitiesAndBlackouts() throws Exception {
        SlotTemplate weekdaysOnly = new SlotTemplate("home-0900", "home", null, 0b0011111, LocalTime.of(9, 0), LocalTime.of(10, 0), 5);
        SlotTemplate puneOnly = new SlotTemplate("home-1000", "home", "pune", 127, LocalTime.of(10, 0), LocalTime.of(11, 0), 5);
        SlotBlackout friday = blackout(THU.plusDays(1), "home", null);
        List<SlotDayDto> days = build(THU.atTime(5, 0), "home", List.of(weekdaysOnly, puneOnly), List.of(friday), Map.of());
        assertThat(starts(days.get(0))).containsExactly("09:00");   // Thursday, Bengaluru: no Pune slot
        assertThat(days.get(1).slots()).isEmpty();                  // Friday blacked out for home visits
        assertThat(starts(days.get(2))).isEmpty();                  // Saturday: weekdays-only template
        // a lab-only blackout doesn't affect home visits
        assertThat(build(THU.atTime(5, 0), "home", List.of(weekdaysOnly), List.of(blackout(THU.plusDays(1), "lab", null)), Map.of())
            .get(1).slots()).hasSize(1);
    }

    @Test
    void periodsMatchTheFrontend() {
        assertThat(SlotCalendar.period(LocalTime.of(11, 59))).isEqualTo("Morning");
        assertThat(SlotCalendar.period(LocalTime.of(12, 0))).isEqualTo("Afternoon");
        assertThat(SlotCalendar.period(LocalTime.of(16, 0))).isEqualTo("Evening");
    }

    private static SlotBlackout blackout(LocalDate date, String mode, String city) throws Exception {
        var ctor = SlotBlackout.class.getDeclaredConstructor();
        ctor.setAccessible(true);
        SlotBlackout b = ctor.newInstance();
        b.setDate(date);
        b.setMode(mode);
        b.setCitySlug(city);
        b.setReason("test");
        return b;
    }

}
