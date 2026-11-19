package com.healthapp.controller;

import java.util.List;

import com.healthapp.dto.SlotDtos.SlotDayDto;
import com.healthapp.service.SlotService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Slots", description = "Collection time slots (public)")
@RestController
@RequestMapping("/api/slots")
@RequiredArgsConstructor
public class SlotController {

    private final SlotService slots;

    @Operation(summary = "Bookable slots per day, today first. Times are Asia/Kolkata local time.")
    @GetMapping
    public List<SlotDayDto> days(
        @RequestParam @Pattern(regexp = "home|lab", message = "must be 'home' or 'lab'") String mode,
        @RequestParam(required = false) String city,
        @RequestParam(defaultValue = "7") @Min(1) @Max(14) int days) {
        return slots.days(mode, city == null || city.isBlank() ? null : city, days);
    }
}
