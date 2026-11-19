package com.healthapp.repository;

import java.util.List;

import com.healthapp.entity.SlotTemplate;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SlotTemplateRepository extends JpaRepository<SlotTemplate, String> {
    List<SlotTemplate> findByModeAndActiveTrueOrderByStartTime(String mode);

    List<SlotTemplate> findAllByOrderByModeAscStartTimeAsc();
}
