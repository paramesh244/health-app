package com.healthapp.util;

import java.time.LocalTime;

/** Morning before 12:00, Afternoon before 16:00, else Evening — the frontend's grouping. */
public final class SlotPeriods {

    private SlotPeriods() {}

    public static String of(LocalTime start) {
        int h = start.getHour();
        return h < 12 ? "Morning" : h < 16 ? "Afternoon" : "Evening";
    }
}
