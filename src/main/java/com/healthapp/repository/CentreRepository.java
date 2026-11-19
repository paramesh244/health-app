package com.healthapp.repository;

import java.util.List;

import com.healthapp.entity.Centre;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CentreRepository extends JpaRepository<Centre, String> {
    List<Centre> findByActiveTrueOrderBySortOrder();

    List<Centre> findAllByOrderByCitySlugAscSortOrderAsc();

    List<Centre> findByCitySlugOrderBySortOrder(String citySlug);
}
