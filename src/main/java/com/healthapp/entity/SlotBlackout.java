package com.healthapp.entity;

import java.time.LocalDate;
import java.util.UUID;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** A day without collections. null mode/city = applies to all. */
@Entity
@Table(name = "slot_blackout")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SlotBlackout {

    @Id
    private UUID id;
    private LocalDate date;
    private String mode;
    private String citySlug;
    private String reason;

    public SlotBlackout(LocalDate date, String mode, String citySlug, String reason) {
        this.id = UUID.randomUUID();
        this.date = date;
        this.mode = mode;
        this.citySlug = citySlug;
        this.reason = reason;
    }
}
