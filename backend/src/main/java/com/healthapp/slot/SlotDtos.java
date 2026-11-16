package com.healthapp.slot;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;

/** Mirrors Slot (booking.model.ts) and SlotDay (slot.service.ts) in the frontend. */
public final class SlotDtos {

    private SlotDtos() {}

    /**
     * {@code id} is "{date}_{templateId}" (or "{date}_express"); bookings send it back to reserve the slot.
     * {@code express} is only present (true) for the same-day express window.
     */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record SlotDto(String id, String date, String start, String end, String period, int available, Boolean express) {}

    public record SlotDayDto(String date, List<SlotDto> slots) {}
}
