package com.healthapp.config;

import org.springframework.cache.annotation.EnableCaching;
import org.springframework.context.annotation.Configuration;

/**
 * Reference data (catalog, cities, centres, coupons) is small and rarely changes, so it is
 * cached in memory. Admin write APIs (Phase 7) must evict the matching cache via {@code @CacheEvict}.
 */
@Configuration
@EnableCaching
public class CacheConfig {

    public static final String CATALOG = "catalog";
    public static final String CITIES = "cities";
    public static final String CENTRES = "centres";
    public static final String COUPONS = "coupons";
}
