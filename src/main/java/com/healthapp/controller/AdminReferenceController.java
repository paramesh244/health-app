package com.healthapp.controller;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import com.healthapp.dto.AdminDtos.AdminCouponDto;
import com.healthapp.dto.AdminDtos.BlackoutDto;
import com.healthapp.dto.AdminDtos.BlackoutRequest;
import com.healthapp.dto.AdminDtos.CouponRequest;
import com.healthapp.dto.AdminDtos.SlotTemplateDto;
import com.healthapp.dto.AdminDtos.SlotTemplateRequest;
import com.healthapp.dto.AdminDtos.SlotUsageDto;
import com.healthapp.service.AdminReferenceService;
import com.healthapp.util.CurrentStaff;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** ADMIN: coupons and collection slots. */
@Tag(name = "Admin · Coupons & slots")
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminReferenceController {

    private final AdminReferenceService service;

    @Operation(summary = "All coupons incl. inactive/expired, with how often each was used")
    @GetMapping("/coupons")
    public List<AdminCouponDto> coupons() {
        return service.coupons();
    }

    @PostMapping("/coupons")
    @ResponseStatus(HttpStatus.CREATED)
    public AdminCouponDto createCoupon(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody CouponRequest req) {
        return service.saveCoupon(CurrentStaff.of(jwt), req.code(), req, true);
    }

    @Operation(summary = "Update; retire a coupon with active=false or validTo")
    @PutMapping("/coupons/{code}")
    public AdminCouponDto updateCoupon(@AuthenticationPrincipal Jwt jwt, @PathVariable String code, @Valid @RequestBody CouponRequest req) {
        return service.saveCoupon(CurrentStaff.of(jwt), code, req, false);
    }

    @GetMapping("/slots/templates")
    public List<SlotTemplateDto> templates() {
        return service.templates();
    }

    @PostMapping("/slots/templates")
    @ResponseStatus(HttpStatus.CREATED)
    public SlotTemplateDto createTemplate(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody SlotTemplateRequest req) {
        return service.saveTemplate(CurrentStaff.of(jwt), req.id(), req, true);
    }

    @Operation(summary = "Change hours, days, capacity or active. Existing bookings are kept")
    @PutMapping("/slots/templates/{id}")
    public SlotTemplateDto updateTemplate(@AuthenticationPrincipal Jwt jwt, @PathVariable String id, @Valid @RequestBody SlotTemplateRequest req) {
        return service.saveTemplate(CurrentStaff.of(jwt), id, req, false);
    }

    @Operation(summary = "Upcoming blackout days")
    @GetMapping("/slots/blackouts")
    public List<BlackoutDto> blackouts() {
        return service.blackouts();
    }

    @PostMapping("/slots/blackouts")
    @ResponseStatus(HttpStatus.CREATED)
    public BlackoutDto addBlackout(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody BlackoutRequest req) {
        return service.addBlackout(CurrentStaff.of(jwt), req);
    }

    @DeleteMapping("/slots/blackouts/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeBlackout(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        service.removeBlackout(CurrentStaff.of(jwt), id);
    }

    @Operation(summary = "Capacity and places taken per slot on a day")
    @GetMapping("/slots/usage")
    public List<SlotUsageDto> usage(@RequestParam LocalDate date) {
        return service.usage(date);
    }
}
