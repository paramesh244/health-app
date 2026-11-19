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

/** A family member tests can be booked for. */
@Entity
@Table(name = "patient")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Patient {

    public static final String SELF = "Self";

    /** Client-generated UUID (or server-generated when the client sends none). */
    @Id
    private UUID id;
    private UUID userId;
    private String name;
    private int age;
    /** Male | Female | Other. */
    private String gender;
    /** Self | Spouse | Father | Mother | Son | Daughter | Sibling | Other. */
    private String relation;
    private Instant createdAt;
    private Instant updatedAt;

    public Patient(UUID id, UUID userId, Instant now) {
        this.id = id;
        this.userId = userId;
        this.createdAt = now;
    }

    public boolean isSelf() {
        return SELF.equals(relation);
    }
}
