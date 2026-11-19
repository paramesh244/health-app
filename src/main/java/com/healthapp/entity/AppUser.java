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

/** A customer, identified by their mobile number (staff sign in with a username: {@link StaffAccount}). */
@Entity
@Table(name = "app_user")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class AppUser {

    /** Role claim in customer access tokens (staff roles live on {@link StaffAccount}). */
    public static final String ROLE_USER = "USER";

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    /** 10-digit Indian mobile number without +91. */
    private String phone;
    /** Empty until the user fills in their profile. */
    private String name;
    private String email;
    private Instant createdAt;
    private Instant updatedAt;

    public static AppUser newCustomer(String phone, Instant now) {
        AppUser u = new AppUser();
        u.phone = phone;
        u.name = "";
        u.createdAt = now;
        u.updatedAt = now;
        return u;
    }
}
