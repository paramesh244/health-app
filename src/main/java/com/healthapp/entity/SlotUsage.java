package com.healthapp.entity;

import java.io.Serializable;
import java.time.LocalDate;

import jakarta.persistence.Embeddable;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Bookings taken for one slot on one day. Changed only through the atomic queries in SlotUsageRepository. */
@Entity
@Table(name = "slot_usage")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SlotUsage {

    @Embeddable
    @Getter
    @EqualsAndHashCode
    @NoArgsConstructor(access = AccessLevel.PROTECTED)
    public static class Key implements Serializable {
        private LocalDate slotDate;
        private String slotKey;

        public Key(LocalDate slotDate, String slotKey) {
            this.slotDate = slotDate;
            this.slotKey = slotKey;
        }
    }

    @EmbeddedId
    private Key id;
    private int bookedCount;
}
