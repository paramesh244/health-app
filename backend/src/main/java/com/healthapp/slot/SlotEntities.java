package com.healthapp.slot;

import java.io.Serializable;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

import jakarta.persistence.Embeddable;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.AccessLevel;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

/** A recurring bookable window, e.g. home visits 07:00–08:00 every day, capacity 5. */
@Entity
@Table(name = "slot_template")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class SlotTemplate {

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

    SlotTemplate(String id, String mode, String citySlug, int weekdays, LocalTime start, LocalTime end, int capacity) {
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

interface SlotTemplateRepository extends JpaRepository<SlotTemplate, String> {
    List<SlotTemplate> findByModeAndActiveTrueOrderByStartTime(String mode);
}

/** A day without collections. null mode/city = applies to all. */
@Entity
@Table(name = "slot_blackout")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class SlotBlackout {

    @Id
    private UUID id;
    private LocalDate date;
    private String mode;
    private String citySlug;
    private String reason;
}

interface SlotBlackoutRepository extends JpaRepository<SlotBlackout, UUID> {
    List<SlotBlackout> findByDateBetween(LocalDate from, LocalDate to);
}

/** Bookings taken for one slot on one day. Updated by bookings in Phase 5 (optimistic locking). */
@Entity
@Table(name = "slot_usage")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class SlotUsage {

    @Embeddable
    @Getter
    @EqualsAndHashCode
    @NoArgsConstructor(access = AccessLevel.PROTECTED)
    static class Key implements Serializable {
        private LocalDate slotDate;
        private String slotKey;

        Key(LocalDate slotDate, String slotKey) {
            this.slotDate = slotDate;
            this.slotKey = slotKey;
        }
    }

    @EmbeddedId
    private Key id;
    private int bookedCount;

    @Version
    private int version;
}

interface SlotUsageRepository extends JpaRepository<SlotUsage, SlotUsage.Key> {
    @Query("select u from SlotUsage u where u.id.slotDate between :from and :to")
    List<SlotUsage> findBetween(LocalDate from, LocalDate to);
}
