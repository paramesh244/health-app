package com.healthapp.account;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

interface PatientRepository extends JpaRepository<Patient, UUID> {
    List<Patient> findByUserIdOrderByCreatedAt(UUID userId);

    long countByUserId(UUID userId);

    boolean existsByUserIdAndRelationAndIdNot(UUID userId, String relation, UUID id);
}

interface AddressRepository extends JpaRepository<Address, UUID> {
    List<Address> findByUserIdOrderByCreatedAt(UUID userId);

    long countByUserId(UUID userId);
}
