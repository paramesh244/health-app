package com.healthapp.repository;

import java.util.List;

import com.healthapp.entity.CatalogItem;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CatalogItemRepository extends JpaRepository<CatalogItem, String> {
    List<CatalogItem> findByActiveTrueOrderBySortOrder();
}
