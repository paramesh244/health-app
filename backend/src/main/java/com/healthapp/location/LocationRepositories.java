package com.healthapp.location;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

interface CityRepository extends JpaRepository<City, String> {
    List<City> findByActiveTrueOrderBySortOrder();
}

interface CentreRepository extends JpaRepository<Centre, String> {
    List<Centre> findByActiveTrueOrderBySortOrder();
}
