package com.healthapp.pricing;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Locale;

import com.healthapp.catalog.CatalogDtos.CatalogItemDto;
import com.healthapp.catalog.CatalogService;
import com.healthapp.common.BusinessRuleException;
import com.healthapp.common.Inr;
import com.healthapp.common.NotFoundException;
import com.healthapp.config.AppProperties;
import com.healthapp.coupon.CouponService;
import com.healthapp.coupon.CouponService.CouponDto;
import com.healthapp.pricing.PricingDtos.Bill;
import com.healthapp.pricing.PricingDtos.CouponResult;
import com.healthapp.pricing.PricingDtos.PricedLine;
import com.healthapp.pricing.PricingDtos.QuoteRequest;
import org.springframework.stereotype.Service;

/**
 * Bill calculation — a port of computeBill()/evaluateCoupon() in frontend/src/app/core/utils/pricing.ts,
 * with identical rules and messages. Bookings (Phase 5) use this too, so a client-sent total is never trusted.
 */
@Service
public class PricingService {

    private final CatalogService catalog;
    private final CouponService coupons;
    private final AppProperties.Pricing rules;

    PricingService(CatalogService catalog, CouponService coupons, AppProperties props) {
        this.catalog = catalog;
        this.coupons = coupons;
        this.rules = props.pricing();
    }

    /** Prices the request with current catalog prices; inactive or unknown items are rejected. */
    public Bill quote(QuoteRequest req) {
        List<PricedLine> lines = req.lines().stream().map(l -> {
            CatalogItemDto item;
            try {
                item = catalog.getById(l.itemId());
            } catch (NotFoundException e) {
                throw BusinessRuleException.unprocessable("One of the tests in your cart is no longer available. Please remove it.");
            }
            return new PricedLine(item.price(), item.mrp(), l.qty());
        }).toList();
        return price(lines, req.couponCode(), req.mode());
    }

    static Bill computeBill(List<PricedLine> lines, String couponCode, String mode, List<CouponDto> available,
                            AppProperties.Pricing rules) {
        BigDecimal mrp = lines.stream().map(l -> l.mrp().multiply(BigDecimal.valueOf(l.qty()))).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal price = lines.stream().map(l -> l.price().multiply(BigDecimal.valueOf(l.qty()))).reduce(BigDecimal.ZERO, BigDecimal::add);
        Evaluated eval = evaluateCoupon(couponCode, price, available);
        BigDecimal coupon = eval.result().ok() ? eval.result().discount() : BigDecimal.ZERO;
        boolean feeApplies = "home".equals(mode) && price.signum() > 0 && price.compareTo(rules.freeCollectionThreshold()) < 0;
        BigDecimal fee = feeApplies ? rules.collectionFee() : BigDecimal.ZERO;
        BigDecimal total = price.subtract(coupon).add(fee).max(BigDecimal.ZERO);
        return new Bill(mrp, price, mrp.subtract(price), coupon, eval.result().ok() ? eval.code() : null, fee, total, eval.result());
    }

    /** Prices lines whose unit prices the caller already took from the catalog (used by bookings). */
    public Bill price(List<PricedLine> lines, String couponCode, String mode) {
        return computeBill(lines, couponCode, mode, coupons.available(), rules);
    }

    record Evaluated(CouponResult result, String code) {}

    static Evaluated evaluateCoupon(String code, BigDecimal subtotal, List<CouponDto> available) {
        if (code == null || code.isBlank()) return new Evaluated(new CouponResult(false, BigDecimal.ZERO, ""), null);
        String wanted = code.trim().toUpperCase(Locale.ROOT);
        CouponDto c = available.stream().filter(x -> x.code().equals(wanted)).findFirst().orElse(null);
        if (c == null) {
            return new Evaluated(new CouponResult(false, BigDecimal.ZERO, "This code isn’t valid. Check the spelling and try again."), null);
        }
        if (subtotal.compareTo(c.minOrder()) < 0) {
            return new Evaluated(new CouponResult(false, BigDecimal.ZERO,
                "Add ₹" + Inr.format(c.minOrder().subtract(subtotal)) + " more to use " + c.code() + "."), null);
        }
        BigDecimal raw = "percent".equals(c.type())
            ? subtotal.multiply(c.value()).divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP)
            : c.value();
        BigDecimal discount = raw.min(c.maxDiscount() != null ? c.maxDiscount() : raw).min(subtotal);
        return new Evaluated(new CouponResult(true, discount, c.code() + " applied — you save ₹" + Inr.format(discount)), c.code());
    }
}
