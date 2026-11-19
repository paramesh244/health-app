package com.healthapp.entity;

import java.time.LocalTime;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** A recurring bookable window, e.g. home visits 07:00–08:00 every day, capacity 5. */
@Entity
@Table(name = "slot_template")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SlotTemplate {

    @Id
    private String id;
    private String mode;
    /** null = every city. */
    private String citySlug;
    /** Bit 0 = Monday … bit 6 = Sunday. */
    private short weekdays;
    private LocalTime startTime;
    private LocalTime endTime;
    private int capacity;
    private boolean active;

    public SlotTemplate(String id, String mode, String citySlug, int weekdays, LocalTime start, LocalTime end, int capacity) {
        this.id = id;
        this.mode = mode;
        this.citySlug = citySlug;
        this.weekdays = (short) weekdays;
        this.startTime = start;
        this.endTime = end;
        this.capacity = capacity;
        this.active = true;
    }
}
