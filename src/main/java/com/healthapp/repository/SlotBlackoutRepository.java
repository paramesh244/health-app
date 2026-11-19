package com.healthapp.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import com.healthapp.entity.SlotBlackout;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SlotBlackoutRepository extends JpaRepository<SlotBlackout, UUID> {
    List<SlotBlackout> findByDateBetween(LocalDate from, LocalDate to);

    List<SlotBlackout> findByDateGreaterThanEqualOrderByDate(java.time.LocalDate from);
}
