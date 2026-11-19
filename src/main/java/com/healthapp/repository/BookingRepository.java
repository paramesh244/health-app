package com.healthapp.repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.healthapp.entity.Booking;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BookingRepository extends JpaRepository<Booking, UUID> {
    List<Booking> findByUserIdOrderByCreatedAtDesc(UUID userId);

    Optional<Booking> findByCodeAndUserId(String code, UUID userId);

    boolean existsByCode(String code);

    Optional<Booking> findByCode(String code);

    List<Booking> findByStatusAndCreatedAtBefore(String status, Instant before);

    List<Booking> findByStatusInAndUpdatedAtBefore(java.util.Collection<String> statuses, Instant before);
}
