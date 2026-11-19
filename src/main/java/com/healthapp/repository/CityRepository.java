package com.healthapp.repository;

import java.util.List;

import com.healthapp.entity.City;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CityRepository extends JpaRepository<City, String> {
    List<City> findByActiveTrueOrderBySortOrder();

    List<City> findAllByOrderBySortOrder();
}
