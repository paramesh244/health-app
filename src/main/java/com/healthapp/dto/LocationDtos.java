package com.healthapp.dto;

import java.math.BigDecimal;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.healthapp.entity.Centre;
import com.healthapp.entity.City;

/** JSON shapes mirroring frontend/src/app/core/models/centre.model.ts and location.service.ts. */
public final class LocationDtos {

    private LocationDtos() {}

    public record CityDto(String slug, String name, List<String> areas, List<String> pincodePrefixes) {
        public static CityDto from(City c) {
            return new CityDto(c.getSlug(), c.getName(), List.copyOf(c.getAreas()), List.copyOf(c.getPincodePrefixes()));
        }
    }

    public record CentreDto(String id, String city, String name, String address, String area, String timings, String phone,
                            BigDecimal distanceKm, BigDecimal rating, List<String> facilities) {
        public static CentreDto from(Centre c) {
            return new CentreDto(c.getId(), c.getCitySlug(), c.getName(), c.getAddress(), c.getArea(), c.getTimings(),
                c.getPhone(), c.getDistanceKm(), c.getRating(), List.copyOf(c.getFacilities()));
        }
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record Serviceability(boolean serviceable, CityDto city, String message) {}
}
