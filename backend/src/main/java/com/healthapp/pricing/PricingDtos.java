package com.healthapp.pricing;

import java.math.BigDecimal;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Mirrors BillSummary (booking.model.ts) and CouponResult (core/utils/pricing.ts). */
public final class PricingDtos {

    private PricingDtos() {}

    /** One priced line: unit price/MRP × quantity (number of patients). */
    public record PricedLine(BigDecimal price, BigDecimal mrp, int qty) {}

    public record CouponResult(boolean ok, BigDecimal discount, String message) {}

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record Bill(
        BigDecimal mrp,
        BigDecimal price,
        BigDecimal discount,
        BigDecimal coupon,
        String couponCode,
        BigDecimal collectionFee,
        BigDecimal total,
        CouponResult couponResult) {}

    /** {@code qty} = number of patients the item is booked for (0 is allowed while choosing). */
    public record QuoteLine(@NotBlank String itemId, @Min(0) @Max(20) int qty) {}

    public record QuoteRequest(
        @NotEmpty(message = "Add at least one test") @Size(max = 50) List<@Valid @NotNull QuoteLine> lines,
        @Size(max = 30) String couponCode,
        @NotNull @Pattern(regexp = "home|lab", message = "must be 'home' or 'lab'") String mode) {}
}
