package com.healthapp.controller;

import java.util.List;

import com.healthapp.dto.AdminDtos.AdminCatalogItemDto;
import com.healthapp.dto.AdminDtos.AdminCentreDto;
import com.healthapp.dto.AdminDtos.AdminCityDto;
import com.healthapp.dto.AdminDtos.CatalogItemRequest;
import com.healthapp.dto.AdminDtos.CentreRequest;
import com.healthapp.dto.AdminDtos.CityRequest;
import com.healthapp.dto.PageDto;
import com.healthapp.service.AdminCatalogService;
import com.healthapp.util.CurrentStaff;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** SUPER_ADMIN only: the catalog (tests and packages), cities and centres. */
@Tag(name = "Admin · Catalog (super admin)")
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminCatalogController {

    private final AdminCatalogService catalog;

    @Operation(summary = "All items incl. inactive. kind: test|package; active: true|false; q: name or slug")
    @GetMapping("/catalog/items")
    public PageDto<AdminCatalogItemDto> items(@RequestParam(required = false) String kind, @RequestParam(required = false) Boolean active,
                                              @RequestParam(required = false) String q,
                                              @RequestParam(defaultValue = "0") @Min(0) int page,
                                              @RequestParam(defaultValue = "50") @Min(1) @Max(200) int size) {
        return catalog.items(kind, active, q, page, size);
    }

    @GetMapping("/catalog/items/{id}")
    public AdminCatalogItemDto item(@PathVariable String id) {
        return catalog.item(id);
    }

    @Operation(summary = "Create a test or package; id becomes t-{slug} or p-{slug}. 409 SLUG_TAKEN")
    @PostMapping("/catalog/items")
    @ResponseStatus(HttpStatus.CREATED)
    public AdminCatalogItemDto create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody CatalogItemRequest req) {
        return catalog.createItem(CurrentStaff.of(jwt), req);
    }

    @Operation(summary = "Update (prices, content, tags, active…). New prices apply to new bookings only")
    @PutMapping("/catalog/items/{id}")
    public AdminCatalogItemDto update(@AuthenticationPrincipal Jwt jwt, @PathVariable String id, @Valid @RequestBody CatalogItemRequest req) {
        return catalog.updateItem(CurrentStaff.of(jwt), id, req);
    }

    @Operation(summary = "Delete an item that was never booked. 409 ITEM_IN_USE otherwise (deactivate it instead)")
    @DeleteMapping("/catalog/items/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal Jwt jwt, @PathVariable String id) {
        catalog.deleteItem(CurrentStaff.of(jwt), id);
    }

    @GetMapping("/cities")
    public List<AdminCityDto> cities() {
        return catalog.cities();
    }

    @PostMapping("/cities")
    @ResponseStatus(HttpStatus.CREATED)
    public AdminCityDto createCity(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody CityRequest req) {
        return catalog.saveCity(CurrentStaff.of(jwt), req.slug(), req, true);
    }

    @PutMapping("/cities/{slug}")
    public AdminCityDto updateCity(@AuthenticationPrincipal Jwt jwt, @PathVariable String slug, @Valid @RequestBody CityRequest req) {
        return catalog.saveCity(CurrentStaff.of(jwt), slug, req, false);
    }

    @GetMapping("/centres")
    public List<AdminCentreDto> centres(@RequestParam(required = false) String city) {
        return catalog.centres(city);
    }

    @PostMapping("/centres")
    @ResponseStatus(HttpStatus.CREATED)
    public AdminCentreDto createCentre(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody CentreRequest req) {
        return catalog.saveCentre(CurrentStaff.of(jwt), req.id(), req, true);
    }

    @PutMapping("/centres/{id}")
    public AdminCentreDto updateCentre(@AuthenticationPrincipal Jwt jwt, @PathVariable String id, @Valid @RequestBody CentreRequest req) {
        return catalog.saveCentre(CurrentStaff.of(jwt), id, req, false);
    }
}
