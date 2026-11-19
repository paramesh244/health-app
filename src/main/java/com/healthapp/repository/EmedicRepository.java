package com.healthapp.repository;

import java.util.List;
import java.util.UUID;

import com.healthapp.entity.Emedic;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EmedicRepository extends JpaRepository<Emedic, UUID> {
    List<Emedic> findByActiveTrue();
}
