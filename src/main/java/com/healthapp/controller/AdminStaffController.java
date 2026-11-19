package com.healthapp.controller;

import java.util.List;
import java.util.UUID;

import com.healthapp.dto.PageDto;
import com.healthapp.dto.StaffDtos.CreateAdminRequest;
import com.healthapp.dto.StaffDtos.ResetPasswordRequest;
import com.healthapp.dto.StaffDtos.StaffDto;
import com.healthapp.dto.StaffDtos.UpdateAdminRequest;
import com.healthapp.entity.StaffAccount;
import com.healthapp.service.AuditService;
import com.healthapp.service.AuditService.AuditDto;
import com.healthapp.service.StaffAccountService;
import com.healthapp.util.CurrentStaff;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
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

/** SUPER_ADMIN only: admin accounts and the audit log. */
@Tag(name = "Admin · Admins & audit (super admin)")
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminStaffController {

    private final StaffAccountService staff;
    private final AuditService audit;

    @GetMapping("/admins")
    public List<StaffDto> list() {
        return staff.list(List.of(StaffAccount.SUPER_ADMIN, StaffAccount.ADMIN));
    }

    @Operation(summary = "Create an admin or super admin with a temporary password (changed at first login). 409 USERNAME_TAKEN")
    @PostMapping("/admins")
    @ResponseStatus(HttpStatus.CREATED)
    public StaffDto create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody CreateAdminRequest req) {
        return staff.createAdmin(CurrentStaff.of(jwt), req.username(), req.name(), req.role(), req.password());
    }

    @Operation(summary = "Rename, change role, enable/disable. The last active super admin can't be demoted or disabled")
    @PutMapping("/admins/{id}")
    public StaffDto update(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id, @Valid @RequestBody UpdateAdminRequest req) {
        return staff.updateAdmin(CurrentStaff.of(jwt), id, req.name(), req.role(), req.active());
    }

    @Operation(summary = "Set a temporary password; their sessions end and they must change it at next login")
    @PostMapping("/admins/{id}/password")
    public StaffDto resetPassword(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id, @Valid @RequestBody ResetPasswordRequest req) {
        return staff.resetAdminPassword(CurrentStaff.of(jwt), id, req.password());
    }

    @Operation(summary = "Admin changes, newest first; filter by entity (e.g. catalog_item, booking), entity id or staff id")
    @GetMapping("/audit")
    public PageDto<AuditDto> audit(@RequestParam(required = false) String entity, @RequestParam(required = false) String entityId,
                                   @RequestParam(required = false) UUID staffId,
                                   @RequestParam(defaultValue = "0") @Min(0) int page,
                                   @RequestParam(defaultValue = "50") @Min(1) @Max(200) int size) {
        return audit.search(entity, entityId, staffId, page, size);
    }
}
