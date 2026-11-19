package com.healthapp.entity;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** A saved home-collection address. */
@Entity
@Table(name = "address")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Address {

    @Id
    private UUID id;
    private UUID userId;
    /** Home | Work | Other. */
    private String label;
    private String line1;
    private String line2;
    private String landmark;
    /** City name, derived from the pincode on save. */
    private String city;
    private String pincode;
    private Instant createdAt;
    private Instant updatedAt;

    public Address(UUID id, UUID userId, Instant now) {
        this.id = id;
        this.userId = userId;
        this.createdAt = now;
    }
}
