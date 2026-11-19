package com.healthapp.repository;

import java.time.LocalDate;
import java.util.List;

import com.healthapp.entity.SlotUsage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface SlotUsageRepository extends JpaRepository<SlotUsage, SlotUsage.Key> {
    @Query("select u from SlotUsage u where u.id.slotDate between :from and :to")
    List<SlotUsage> findBetween(LocalDate from, LocalDate to);

    /** Takes one place if the slot isn't full; returns 1 on success, 0 when full. Safe under concurrency. */
    @Modifying
    @Query(nativeQuery = true, value = """
        INSERT INTO slot_usage (slot_date, slot_key, booked_count) VALUES (:date, :key, 1)
        ON CONFLICT (slot_date, slot_key) DO UPDATE
            SET booked_count = slot_usage.booked_count + 1, version = slot_usage.version + 1
            WHERE slot_usage.booked_count < :capacity""")
    int takeOne(LocalDate date, String key, int capacity);

    @Modifying
    @Query(nativeQuery = true, value = """
        UPDATE slot_usage SET booked_count = booked_count - 1, version = version + 1
        WHERE slot_date = :date AND slot_key = :key AND booked_count > 0""")
    int releaseOne(LocalDate date, String key);
}
