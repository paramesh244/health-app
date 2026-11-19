package com.healthapp.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.healthapp.entity.StaffAccount;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StaffAccountRepository extends JpaRepository<StaffAccount, UUID> {
    Optional<StaffAccount> findByUsername(String username);

    boolean existsByUsername(String username);

    List<StaffAccount> findByRoleInOrderByName(Collection<String> roles);

    long countByRoleAndActiveTrue(String role);

    Optional<StaffAccount> findByEmedicId(UUID emedicId);

    List<StaffAccount> findByEmedicIdIn(Collection<UUID> emedicIds);
}
