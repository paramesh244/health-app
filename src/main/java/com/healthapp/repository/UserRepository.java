package com.healthapp.repository;

import java.util.Optional;
import java.util.UUID;

import com.healthapp.entity.AppUser;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<AppUser, UUID> {
    Optional<AppUser> findByPhone(String phone);
}
