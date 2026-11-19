package com.healthapp.controller;

import com.healthapp.controller.AuthController.RefreshRequest;
import com.healthapp.dto.StaffDtos.ChangePasswordRequest;
import com.healthapp.dto.StaffDtos.LoginRequest;
import com.healthapp.dto.StaffDtos.StaffDto;
import com.healthapp.dto.StaffDtos.StaffSession;
import com.healthapp.service.StaffAccountService;
import com.healthapp.service.TokenService;
import com.healthapp.util.CurrentStaff;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Username + password login for super admins, admins and eMedics. Customers use /api/auth (phone + code). */
@Tag(name = "Staff · Auth", description = "Super admin, admin and eMedic login")
@RestController
@RequestMapping("/api/staff")
@RequiredArgsConstructor
public class StaffAuthController {

    private final StaffAccountService staff;
    private final TokenService tokens;

    @Operation(summary = "Log in. 401 wrong username/password, 429 ACCOUNT_LOCKED after repeated failures, 403 ACCOUNT_DISABLED. "
        + "If staff.mustChangePassword is true, the token only allows POST /api/staff/me/password")
    @PostMapping("/auth/login")
    public StaffSession login(@Valid @RequestBody LoginRequest req) {
        return staff.login(req.username(), req.password());
    }

    @PostMapping("/auth/refresh")
    public StaffSession refresh(@Valid @RequestBody RefreshRequest req) {
        return staff.refresh(req.refreshToken());
    }

    @PostMapping("/auth/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(@Valid @RequestBody RefreshRequest req) {
        tokens.revoke(req.refreshToken());
    }

    @GetMapping("/me")
    public StaffDto me(@AuthenticationPrincipal Jwt jwt) {
        return staff.me(CurrentStaff.of(jwt).id());
    }

    @Operation(summary = "Change your password (required after a reset). Other sessions end; a fresh session is returned")
    @PostMapping("/me/password")
    public StaffSession changePassword(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ChangePasswordRequest req) {
        return staff.changePassword(CurrentStaff.of(jwt).id(), req.currentPassword(), req.newPassword());
    }
}
