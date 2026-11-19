package com.healthapp.repository;

import java.util.Optional;
import java.util.UUID;

import com.healthapp.entity.AppUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface UserRepository extends JpaRepository<AppUser, UUID> {
    Optional<AppUser> findByPhone(String phone);

    @Query("select u from AppUser u where :q is null or u.phone like :q or lower(u.name) like :q or lower(u.email) like :q order by u.createdAt desc")
    Page<AppUser> search(String q, Pageable pageable);
}
