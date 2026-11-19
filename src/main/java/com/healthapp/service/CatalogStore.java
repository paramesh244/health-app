package com.healthapp.service;

import java.util.List;

import com.healthapp.config.CacheConfig;
import com.healthapp.dto.CatalogDtos.CatalogItemDto;
import com.healthapp.repository.CatalogItemRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Loads the active catalog once and keeps it cached as immutable DTOs. */
@Component
@RequiredArgsConstructor
public class CatalogStore {

    private final CatalogItemRepository items;

    /** All active items: packages first, then tests (seed order), same as the mock service. */
    @Cacheable(CacheConfig.CATALOG)
    @Transactional(readOnly = true)
    public List<CatalogItemDto> activeItems() {
        return items.findByActiveTrueOrderBySortOrder().stream().map(CatalogItemDto::from).toList();
    }
}
