package com.healthapp.repository;

import java.util.List;
import java.util.UUID;

import com.healthapp.entity.Patient;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PatientRepository extends JpaRepository<Patient, UUID> {
    List<Patient> findByUserIdOrderByCreatedAt(UUID userId);

    long countByUserId(UUID userId);

    boolean existsByUserIdAndRelationAndIdNot(UUID userId, String relation, UUID id);
}
