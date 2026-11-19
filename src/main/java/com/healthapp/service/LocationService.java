package com.healthapp.service;

import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;

import com.healthapp.config.CacheConfig;
import com.healthapp.dto.LocationDtos.CentreDto;
import com.healthapp.dto.LocationDtos.CityDto;
import com.healthapp.dto.LocationDtos.Serviceability;
import com.healthapp.repository.CentreRepository;
import com.healthapp.repository.CityRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class LocationService {

    private static final Pattern PINCODE = Pattern.compile("\\d{6}");

    private final CityRepository cities;
    private final CentreRepository centres;

    @Cacheable(CacheConfig.CITIES)
    @Transactional(readOnly = true)
    public List<CityDto> cities() {
        return cities.findByActiveTrueOrderBySortOrder().stream().map(CityDto::from).toList();
    }

    @Cacheable(CacheConfig.CENTRES)
    @Transactional(readOnly = true)
    public List<CentreDto> centres() {
        return centres.findByActiveTrueOrderBySortOrder().stream().map(CentreDto::from).toList();
    }

    public Optional<CentreDto> centre(String id) {
        return centres().stream().filter(c -> c.id().equals(id)).findFirst();
    }

    /** City serving the pincode, if any. Used by serviceability checks here and by address/booking validation later. */
    public Optional<CityDto> cityForPincode(List<CityDto> all, String pincode) {
        if (pincode == null || !PINCODE.matcher(pincode).matches()) return Optional.empty();
        return all.stream().filter(c -> c.pincodePrefixes().stream().anyMatch(pincode::startsWith)).findFirst();
    }

    /** Same messages as checkPincode() in the frontend's LocationService. */
    public Serviceability checkPincode(List<CityDto> all, String pincode) {
        boolean valid = pincode != null && PINCODE.matcher(pincode).matches();
        return cityForPincode(all, pincode)
            .map(city -> new Serviceability(true, city,
                "We deliver to " + pincode + " · " + city.name() + ". Express collection available."))
            .orElseGet(() -> new Serviceability(false, null, valid
                ? "We don't serve " + pincode + " yet. Try a nearby pincode."
                : "Enter a valid 6-digit pincode."));
    }
}
