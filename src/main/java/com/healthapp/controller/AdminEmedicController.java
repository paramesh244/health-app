package com.healthapp.controller;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import com.healthapp.dto.StaffBookingDtos.AdminEmedicDto;
import com.healthapp.dto.StaffBookingDtos.CreateEmedicLoginRequest;
import com.healthapp.dto.StaffBookingDtos.CreateEmedicRequest;
import com.healthapp.dto.StaffBookingDtos.StaffBookingView;
import com.healthapp.dto.StaffBookingDtos.UpdateEmedicRequest;
import com.healthapp.dto.StaffDtos.ResetPasswordRequest;
import com.healthapp.dto.StaffDtos.StaffDto;
import com.healthapp.service.AdminEmedicService;
import com.healthapp.util.CurrentStaff;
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
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** ADMIN: eMedics (profile + username/password login) and their workload. */
@Tag(name = "Admin · eMedics")
@RestController
@RequestMapping("/api/admin/emedics")
@RequiredArgsConstructor
public class AdminEmedicController {

    private final AdminEmedicService service;

    @Operation(summary = "All eMedics with their login and today's bookings")
    @GetMapping
    public List<AdminEmedicDto> list() {
        return service.list();
    }

    @Operation(summary = "Create an eMedic and their login (temporary password, changed at first login). 409 USERNAME_TAKEN")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AdminEmedicDto create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody CreateEmedicRequest req) {
        return service.create(CurrentStaff.of(jwt), req);
    }

    @Operation(summary = "Update the profile; active=false also disables the login")
    @PutMapping("/{id}")
    public AdminEmedicDto update(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id, @Valid @RequestBody UpdateEmedicRequest req) {
        return service.update(CurrentStaff.of(jwt), id, req);
    }

    @Operation(summary = "Give an existing eMedic (e.g. a seeded one) a login with a temporary password. 409 LOGIN_EXISTS / USERNAME_TAKEN")
    @PostMapping("/{id}/login")
    @ResponseStatus(HttpStatus.CREATED)
    public StaffDto createLogin(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id, @Valid @RequestBody CreateEmedicLoginRequest req) {
        return service.createLogin(CurrentStaff.of(jwt), id, req.username(), req.password());
    }

    @Operation(summary = "Set a temporary password; their sessions end")
    @PostMapping("/{id}/password")
    public StaffDto resetPassword(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id, @Valid @RequestBody ResetPasswordRequest req) {
        return service.resetPassword(CurrentStaff.of(jwt), id, req.password());
    }

    @Operation(summary = "Their bookings on a day (default today)")
    @GetMapping("/{id}/bookings")
    public List<StaffBookingView> bookings(@PathVariable UUID id, @RequestParam(required = false) LocalDate date) {
        return service.bookings(id, date);
    }
}
