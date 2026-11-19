package com.healthapp.repository;

import java.util.List;
import java.util.UUID;

import com.healthapp.entity.Address;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AddressRepository extends JpaRepository<Address, UUID> {
    List<Address> findByUserIdOrderByCreatedAt(UUID userId);

    long countByUserId(UUID userId);
}
