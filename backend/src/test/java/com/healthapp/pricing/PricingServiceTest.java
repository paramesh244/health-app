package com.healthapp.pricing;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.List;

import com.healthapp.config.AppProperties;
import com.healthapp.coupon.CouponService.CouponDto;
import com.healthapp.pricing.PricingDtos.Bill;
import com.healthapp.pricing.PricingDtos.PricedLine;
import org.junit.jupiter.api.Test;

/** The same scenarios the frontend's computeBill() produces (see core/utils/pricing.ts). */
class PricingServiceTest {

    private static final AppProperties.Pricing RULES = new AppProperties.Pricing(new BigDecimal("999"), new BigDecimal("99"));
    private static final List<CouponDto> COUPONS = List.of(
        new CouponDto("WELCOME10", "", "", "percent", bd(10), bd(300), bd(499)),
        new CouponDto("FAMILY20", "", "", "percent", bd(20), bd(800), bd(1999)),
        new CouponDto("HEALTH500", "", "", "flat", bd(500), null, bd(3999)));

    private static BigDecimal bd(long v) {
        return BigDecimal.valueOf(v);
    }

    private static Bill bill(String coupon, String mode, PricedLine... lines) {
        return PricingService.computeBill(List.of(lines), coupon, mode, COUPONS, RULES);
    }

    private static PricedLine line(long price, long mrp, int qty) {
        return new PricedLine(bd(price), bd(mrp), qty);
    }

    @Test
    void addsCollectionFeeBelowThresholdForHomeOnly() {
        Bill home = bill(null, "home", line(349, 550, 1), line(229, 400, 1));
        assertThat(home.price()).isEqualByComparingTo("578");
        assertThat(home.mrp()).isEqualByComparingTo("950");
        assertThat(home.discount()).isEqualByComparingTo("372");
        assertThat(home.collectionFee()).isEqualByComparingTo("99");
        assertThat(home.total()).isEqualByComparingTo("677");
        assertThat(bill(null, "lab", line(349, 550, 1)).collectionFee()).isEqualByComparingTo("0");
        assertThat(bill(null, "home", line(999, 1500, 1)).collectionFee()).isEqualByComparingTo("0"); // threshold is inclusive
        assertThat(bill(null, "home", line(349, 550, 0)).collectionFee()).isEqualByComparingTo("0");  // empty bill: no fee
    }

    @Test
    void multipliesByPatients() {
        Bill b = bill(null, "home", line(1599, 5998, 2), line(499, 713, 3));
        assertThat(b.price()).isEqualByComparingTo("4695");
        assertThat(b.mrp()).isEqualByComparingTo("14135");
    }

    @Test
    void percentCouponIsRoundedAndCapped() {
        Bill small = bill("welcome10", "home", line(1599, 5998, 1));
        assertThat(small.couponResult().ok()).isTrue();
        assertThat(small.coupon()).isEqualByComparingTo("160"); // 159.9 → 160
        assertThat(small.couponCode()).isEqualTo("WELCOME10");
        assertThat(small.couponResult().message()).isEqualTo("WELCOME10 applied — you save ₹160");
        assertThat(small.total()).isEqualByComparingTo("1439");

        Bill capped = bill("WELCOME10", "home", line(14999, 42729, 1));
        assertThat(capped.coupon()).isEqualByComparingTo("300");
    }

    @Test
    void flatCouponAndMinimumOrderMessage() {
        Bill tooSmall = bill("HEALTH500", "home", line(1599, 5998, 1));
        assertThat(tooSmall.couponResult().ok()).isFalse();
        assertThat(tooSmall.coupon()).isEqualByComparingTo("0");
        assertThat(tooSmall.couponCode()).isNull();
        assertThat(tooSmall.couponResult().message()).isEqualTo("Add ₹2,400 more to use HEALTH500.");

        Bill ok = bill("HEALTH500", "home", line(1599, 5998, 3));
        assertThat(ok.coupon()).isEqualByComparingTo("500");
        assertThat(ok.total()).isEqualByComparingTo("4297");
    }

    @Test
    void unknownOrMissingCodes() {
        assertThat(bill("NOPE", "home", line(1599, 5998, 1)).couponResult().message())
            .isEqualTo("This code isn’t valid. Check the spelling and try again.");
        Bill none = bill(" ", "home", line(1599, 5998, 1));
        assertThat(none.couponResult().ok()).isFalse();
        assertThat(none.couponResult().message()).isEmpty();
    }
}
