package com.healthapp.controller;

import java.util.List;

import com.healthapp.dto.LocationDtos.CentreDto;
import com.healthapp.dto.LocationDtos.CityDto;
import com.healthapp.dto.LocationDtos.Serviceability;
import com.healthapp.service.LocationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Locations", description = "Serviceable cities, collection centres and pincode checks (public)")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class LocationController {

    private final LocationService locations;

    @GetMapping("/cities")
    public List<CityDto> cities() {
        return locations.cities();
    }

    @Operation(summary = "Collection centres, optionally for one city")
    @GetMapping("/centres")
    public List<CentreDto> centres(@RequestParam(required = false) String city) {
        List<CentreDto> all = locations.centres();
        return city == null || city.isBlank() ? all : all.stream().filter(c -> c.city().equals(city)).toList();
    }

    @Operation(summary = "Is home collection available for this pincode?")
    @GetMapping("/serviceability")
    public Serviceability serviceability(@RequestParam(defaultValue = "") String pincode) {
        return locations.checkPincode(locations.cities(), pincode.trim());
    }
}
