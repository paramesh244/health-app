package com.healthapp.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.healthapp.entity.StaffAccount;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Staff accounts (super admin, admin, eMedic) and their login. */
public final class StaffDtos {

    private StaffDtos() {}

    public static final String USERNAME = "[A-Za-z0-9._@+-]{3,100}";
    public static final String USERNAME_MESSAGE = "3–100 letters, digits or . _ - @ + (an email address works)";

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record StaffDto(String id, String username, String name, String role, String emedicId, boolean active,
                           boolean mustChangePassword, String lastLoginAt, String createdAt) {
        public static StaffDto from(StaffAccount a) {
            return new StaffDto(a.getId().toString(), a.getUsername(), a.getName(), a.getRole(),
                a.getEmedicId() == null ? null : a.getEmedicId().toString(), a.isActive(), a.isMustChangePassword(),
                a.getLastLoginAt() == null ? null : a.getLastLoginAt().toString(), a.getCreatedAt().toString());
        }
    }

    public record LoginRequest(@NotBlank(message = "Enter your username") String username,
                               @NotBlank(message = "Enter your password") String password) {}

    /** While {@code staff.mustChangePassword} is true the access token only allows changing the password. */
    public record StaffSession(String accessToken, String refreshToken, long expiresIn, StaffDto staff) {}

    public record ChangePasswordRequest(@NotBlank(message = "Enter your current password") String currentPassword,
                                        @NotBlank(message = "Choose a new password") String newPassword) {}

    /** A new admin (or super admin). The password is temporary: they must change it at first login. */
    public record CreateAdminRequest(
        @NotBlank @Pattern(regexp = USERNAME, message = USERNAME_MESSAGE) String username,
        @NotBlank @Size(max = 100) String name,
        @NotBlank @Pattern(regexp = "SUPER_ADMIN|ADMIN", message = "must be SUPER_ADMIN or ADMIN") String role,
        @NotBlank String password) {}

    public record UpdateAdminRequest(
        @NotBlank @Size(max = 100) String name,
        @NotBlank @Pattern(regexp = "SUPER_ADMIN|ADMIN", message = "must be SUPER_ADMIN or ADMIN") String role,
        boolean active) {}

    /** Sets a temporary password; the account must change it at next login and its sessions end. */
    public record ResetPasswordRequest(@NotBlank String password) {}
}
