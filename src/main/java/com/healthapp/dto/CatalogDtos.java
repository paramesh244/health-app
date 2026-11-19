package com.healthapp.dto;

import java.math.BigDecimal;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.healthapp.entity.CatalogItem;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;

/** JSON shapes for the catalog API. Field names mirror frontend/src/app/core/models/catalog.model.ts. */
public final class CatalogDtos {

    private CatalogDtos() {}

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record CatalogItemDto(
        String id,
        String slug,
        String kind,
        String name,
        String description,
        BigDecimal mrp,
        BigDecimal price,
        int parameterCount,
        List<ParameterGroup> groups,
        int tatHours,
        List<String> samples,
        int fastingHours,
        List<String> systems,
        List<String> conditions,
        List<String> audience,
        List<String> whoShouldTake,
        List<String> preparation,
        boolean popular,
        boolean seasonal,
        boolean featured,
        String badge,
        BigDecimal rating,
        int bookings) {

        public static CatalogItemDto from(CatalogItem i) {
            return new CatalogItemDto(i.getId(), i.getSlug(), i.getKind(), i.getName(), i.getDescription(), i.getMrp(),
                i.getPrice(), i.getParameterCount(), List.copyOf(i.getGroups()), i.getTatHours(), List.copyOf(i.getSamples()),
                i.getFastingHours(), List.copyOf(i.getSystems()), List.copyOf(i.getConditions()), List.copyOf(i.getAudience()),
                List.copyOf(i.getWhoShouldTake()), List.copyOf(i.getPreparation()), i.isPopular(), i.isSeasonal(),
                i.isFeatured(), i.getBadge(), i.getRating(), i.getBookingsCount());
        }
    }

    /** Query parameters of {@code GET /api/catalog}; mirrors {@code CatalogQuery} in catalog.service.ts. */
    public record CatalogQuery(
        @Pattern(regexp = "test|package", message = "must be 'test' or 'package'") String kind,
        String q,
        String system,
        String condition,
        @Pattern(regexp = "women|men|seniors|kids", message = "must be women, men, seniors or kids") String audience,
        @PositiveOrZero BigDecimal maxPrice,
        Boolean noFasting,
        Boolean fastReports,
        @Pattern(regexp = "popular|price-asc|price-desc|tat|discount", message = "must be popular, price-asc, price-desc, tat or discount")
        String sort) {}
}
