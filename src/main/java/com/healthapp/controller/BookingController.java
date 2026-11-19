package com.healthapp.controller;

import java.util.List;

import com.healthapp.dto.BookingDtos.BookingDto;
import com.healthapp.dto.BookingDtos.CancelRequest;
import com.healthapp.dto.BookingDtos.CreateBookingRequest;
import com.healthapp.dto.BookingDtos.RescheduleRequest;
import com.healthapp.service.BookingService;
import com.healthapp.util.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Bookings", description = "The signed-in user's bookings")
@RestController
@RequestMapping("/api/me/bookings")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookings;

    @Operation(summary = "All of the user's bookings, newest first")
    @GetMapping
    public List<BookingDto> list(@AuthenticationPrincipal Jwt jwt) {
        return bookings.list(CurrentUser.id(jwt));
    }

    @GetMapping("/{code}")
    public BookingDto get(@AuthenticationPrincipal Jwt jwt, @PathVariable String code) {
        return bookings.get(CurrentUser.id(jwt), code);
    }

    @Operation(summary = "Place a booking. 409 codes: SLOT_FULL, SLOT_UNAVAILABLE, COUPON_INVALID, PRICE_CHANGED")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public BookingDto create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody CreateBookingRequest req) {
        return bookings.create(CurrentUser.id(jwt), req);
    }

    @Operation(summary = "Move to another slot. 409 codes: BOOKING_LOCKED, TOO_LATE, SLOT_FULL, SLOT_UNAVAILABLE")
    @PostMapping("/{code}/reschedule")
    public BookingDto reschedule(@AuthenticationPrincipal Jwt jwt, @PathVariable String code, @Valid @RequestBody RescheduleRequest req) {
        return bookings.reschedule(CurrentUser.id(jwt), code, req.slotId());
    }

    @Operation(summary = "Cancel. 409 codes: BOOKING_LOCKED, TOO_LATE")
    @PostMapping("/{code}/cancel")
    public BookingDto cancel(@AuthenticationPrincipal Jwt jwt, @PathVariable String code, @Valid @RequestBody CancelRequest req) {
        return bookings.cancel(CurrentUser.id(jwt), code, req.reason());
    }
}
