package com.healthapp.entity;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** A staff login (username + password): super admin, admin or eMedic. */
@Entity
@Table(name = "staff_account")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class StaffAccount {

    public static final String SUPER_ADMIN = "SUPER_ADMIN";
    public static final String ADMIN = "ADMIN";
    public static final String EMEDIC = "EMEDIC";

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    /** Lower-case; letters, digits, dot, dash, underscore. */
    private String username;
    private String passwordHash;
    private String name;
    private String role;
    /** Set for EMEDIC accounts: the eMedic profile (bookings are assigned to it). */
    private UUID emedicId;
    private boolean active;
    private boolean mustChangePassword;
    private int failedLogins;
    private Instant lockedUntil;
    private Instant lastLoginAt;
    private Instant passwordChangedAt;
    private Instant createdAt;
    private Instant updatedAt;

    public static StaffAccount create(String username, String passwordHash, String name, String role, UUID emedicId,
                                      boolean mustChangePassword, Instant now) {
        StaffAccount a = new StaffAccount();
        a.username = username;
        a.passwordHash = passwordHash;
        a.name = name;
        a.role = role;
        a.emedicId = emedicId;
        a.active = true;
        a.mustChangePassword = mustChangePassword;
        a.passwordChangedAt = now;
        a.createdAt = now;
        a.updatedAt = now;
        return a;
    }

    public boolean isAdmin() {
        return SUPER_ADMIN.equals(role) || ADMIN.equals(role);
    }
}
