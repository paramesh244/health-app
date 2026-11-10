package com.healthapp.coupon;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.healthapp.config.CacheConfig;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Component;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

interface CouponRepository extends JpaRepository<Coupon, String> {
    List<Coupon> findByActiveTrueOrderBySortOrder();
}

/** Coupon lookups. Discount calculation arrives with PricingService in Phase 4. */
@Service
@RequiredArgsConstructor
public class CouponService {

    /** Mirrors the Coupon interface in frontend/src/app/data/mock/coupons.ts. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record CouponDto(String code, String title, String description, String type, BigDecimal value,
                            BigDecimal maxDiscount, BigDecimal minOrder) {}

    /** Cached snapshot of active coupons; validity windows are applied per request so expiry is never stale. */
    record ActiveCoupon(CouponDto dto, Instant validFrom, Instant validTo) {}

    private final ActiveCoupons activeCoupons;
    private final Clock clock;

    public List<CouponDto> available() {
        Instant now = clock.instant();
        return activeCoupons.load().stream()
            .filter(c -> (c.validFrom() == null || !now.isBefore(c.validFrom())) && (c.validTo() == null || now.isBefore(c.validTo())))
            .map(ActiveCoupon::dto)
            .toList();
    }

    @Component
    @RequiredArgsConstructor
    static class ActiveCoupons {
        private final CouponRepository repo;

        @Cacheable(CacheConfig.COUPONS)
        @Transactional(readOnly = true)
        public List<ActiveCoupon> load() {
            return repo.findByActiveTrueOrderBySortOrder().stream()
                .map(c -> new ActiveCoupon(new CouponDto(c.getCode(), c.getTitle(), c.getDescription(), c.getDiscountType(),
                    c.getDiscountValue(), c.getMaxDiscount(), c.getMinOrder()), c.getValidFrom(), c.getValidTo()))
                .toList();
        }
    }
}
