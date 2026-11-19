package com.healthapp.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.healthapp.dto.CatalogDtos.CatalogItemDto;
import com.healthapp.entity.CatalogItem;
import com.healthapp.entity.Centre;
import com.healthapp.entity.City;
import com.healthapp.entity.Coupon;
import com.healthapp.entity.SlotBlackout;
import com.healthapp.entity.SlotTemplate;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Admin-dashboard shapes for reference data: catalog, cities, centres, coupons and slots. */
public final class AdminDtos {

    private AdminDtos() {}

    public static final String SLUG = "[a-z0-9]+(-[a-z0-9]+)*";
    public static final String SLUG_MESSAGE = "lower-case letters, digits and single dashes";

    // ---- catalog (SUPER_ADMIN) ----

    /** A test or package. Tags must be known category slugs; the price can't be above the MRP. */
    public record CatalogItemRequest(
        @NotNull @Pattern(regexp = "test|package", message = "must be 'test' or 'package'") String kind,
        @NotBlank @Size(max = 100) @Pattern(regexp = SLUG, message = SLUG_MESSAGE) String slug,
        @NotBlank @Size(max = 200) String name,
        @NotBlank @Size(max = 4000) String description,
        @NotNull @DecimalMin("1") @Digits(integer = 8, fraction = 2) BigDecimal mrp,
        @NotNull @DecimalMin("1") @Digits(integer = 8, fraction = 2) BigDecimal price,
        @Min(0) Integer parameterCount,
        @Size(max = 60) List<@Valid @NotNull ParameterGroup> groups,
        @Min(1) @Max(720) int tatHours,
        @NotEmpty List<@NotBlank String> samples,
        @Min(0) @Max(24) int fastingHours,
        List<@NotBlank String> systems,
        List<@NotBlank String> conditions,
        List<@NotBlank String> audience,
        List<@NotBlank String> whoShouldTake,
        List<@NotBlank String> preparation,
        boolean popular,
        boolean seasonal,
        boolean featured,
        @Size(max = 40) String badge,
        @DecimalMin("0") @DecimalMax("5") BigDecimal rating,
        int sortOrder,
        boolean active) {}

    /** The customer shape plus what only the dashboard needs. */
    public record AdminCatalogItemDto(CatalogItemDto item, boolean active, int sortOrder, Instant updatedAt) {
        public static AdminCatalogItemDto from(CatalogItem i) {
            return new AdminCatalogItemDto(CatalogItemDto.from(i), i.isActive(), i.getSortOrder(), i.getUpdatedAt());
        }
    }

    public record CityRequest(
        @NotBlank @Size(max = 60) @Pattern(regexp = SLUG, message = SLUG_MESSAGE) String slug,
        @NotBlank @Size(max = 100) String name,
        List<@NotBlank String> areas,
        @NotEmpty(message = "A city needs at least one pincode prefix") List<@Pattern(regexp = "\\d{1,6}", message = "pincode prefixes are 1–6 digits") String> pincodePrefixes,
        int sortOrder,
        boolean active) {}

    public record AdminCityDto(String slug, String name, List<String> areas, List<String> pincodePrefixes, int sortOrder, boolean active) {
        public static AdminCityDto from(City c) {
            return new AdminCityDto(c.getSlug(), c.getName(), List.copyOf(c.getAreas()), List.copyOf(c.getPincodePrefixes()),
                c.getSortOrder(), c.isActive());
        }
    }

    public record CentreRequest(
        @NotBlank @Size(max = 60) @Pattern(regexp = "[a-z0-9-]+", message = SLUG_MESSAGE) String id,
        @NotBlank String city,
        @NotBlank @Size(max = 150) String name,
        @NotBlank @Size(max = 300) String address,
        @NotBlank @Size(max = 100) String area,
        @NotBlank @Size(max = 100) String timings,
        @NotBlank @Size(max = 20) String phone,
        @DecimalMin("0") BigDecimal distanceKm,
        @DecimalMin("0") @DecimalMax("5") BigDecimal rating,
        List<@NotBlank String> facilities,
        int sortOrder,
        boolean active) {}

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record AdminCentreDto(String id, String city, String name, String address, String area, String timings, String phone,
                                 BigDecimal distanceKm, BigDecimal rating, List<String> facilities, int sortOrder, boolean active) {
        public static AdminCentreDto from(Centre c) {
            return new AdminCentreDto(c.getId(), c.getCitySlug(), c.getName(), c.getAddress(), c.getArea(), c.getTimings(),
                c.getPhone(), c.getDistanceKm(), c.getRating(), List.copyOf(c.getFacilities()), c.getSortOrder(), c.isActive());
        }
    }

    // ---- coupons (ADMIN) ----

    public record CouponRequest(
        @NotBlank @Size(max = 30) @Pattern(regexp = "[A-Z0-9]+", message = "upper-case letters and digits") String code,
        @NotBlank @Size(max = 100) String title,
        @NotBlank @Size(max = 300) String description,
        @NotNull @Pattern(regexp = "percent|flat", message = "must be 'percent' or 'flat'") String type,
        @NotNull @DecimalMin(value = "0", inclusive = false) @Digits(integer = 8, fraction = 2) BigDecimal value,
        @DecimalMin(value = "0", inclusive = false) BigDecimal maxDiscount,
        @NotNull @DecimalMin("0") BigDecimal minOrder,
        Instant validFrom,
        Instant validTo,
        int sortOrder,
        boolean active) {}

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record AdminCouponDto(String code, String title, String description, String type, BigDecimal value, BigDecimal maxDiscount,
                                 BigDecimal minOrder, Instant validFrom, Instant validTo, int sortOrder, boolean active, long timesUsed) {
        public static AdminCouponDto from(Coupon c, long timesUsed) {
            return new AdminCouponDto(c.getCode(), c.getTitle(), c.getDescription(), c.getDiscountType(), c.getDiscountValue(),
                c.getMaxDiscount(), c.getMinOrder(), c.getValidFrom(), c.getValidTo(), c.getSortOrder(), c.isActive(), timesUsed);
        }
    }

    // ---- slots (ADMIN) ----

    /** {@code weekdays}: bit 0 = Monday … bit 6 = Sunday (127 = every day). {@code city} null = every city. */
    public record SlotTemplateRequest(
        @NotBlank @Size(max = 40) @Pattern(regexp = "[a-z0-9-]+", message = SLUG_MESSAGE) String id,
        @NotNull @Pattern(regexp = "home|lab", message = "must be 'home' or 'lab'") String mode,
        String city,
        @Min(1) @Max(127) int weekdays,
        @NotNull LocalTime start,
        @NotNull LocalTime end,
        @Min(0) @Max(500) int capacity,
        boolean active) {}

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record SlotTemplateDto(String id, String mode, String city, int weekdays, String start, String end, int capacity, boolean active) {
        public static SlotTemplateDto from(SlotTemplate t) {
            return new SlotTemplateDto(t.getId(), t.getMode(), t.getCitySlug(), t.getWeekdays(), t.getStartTime().toString(),
                t.getEndTime().toString(), t.getCapacity(), t.isActive());
        }
    }

    /** No collections on a day: for one mode and/or one city, or everything when both are null. */
    public record BlackoutRequest(@NotNull LocalDate date, @Pattern(regexp = "home|lab", message = "must be 'home' or 'lab'") String mode,
                                  String city, @NotBlank @Size(max = 200) String reason) {}

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record BlackoutDto(String id, LocalDate date, String mode, String city, String reason) {
        public static BlackoutDto from(SlotBlackout b) {
            return new BlackoutDto(b.getId().toString(), b.getDate(), b.getMode(), b.getCitySlug(), b.getReason());
        }
    }

    /** Places taken per slot on a day. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record SlotUsageDto(String key, String mode, String city, String start, String end, int capacity, int booked) {}
}
