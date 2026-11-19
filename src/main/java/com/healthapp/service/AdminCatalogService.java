package com.healthapp.service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import com.healthapp.config.CacheConfig;
import com.healthapp.dto.AdminDtos.AdminCatalogItemDto;
import com.healthapp.dto.AdminDtos.AdminCentreDto;
import com.healthapp.dto.AdminDtos.AdminCityDto;
import com.healthapp.dto.AdminDtos.CatalogItemRequest;
import com.healthapp.dto.AdminDtos.CentreRequest;
import com.healthapp.dto.AdminDtos.CityRequest;
import com.healthapp.dto.PageDto;
import com.healthapp.dto.ParameterGroup;
import com.healthapp.entity.CatalogItem;
import com.healthapp.entity.Centre;
import com.healthapp.entity.City;
import com.healthapp.exception.BusinessRuleException;
import com.healthapp.exception.NotFoundException;
import com.healthapp.repository.CatalogItemRepository;
import com.healthapp.repository.CentreRepository;
import com.healthapp.repository.CityRepository;
import com.healthapp.util.Categories;
import com.healthapp.util.CurrentStaff;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * SUPER_ADMIN: tests/packages, cities and centres. Every change clears the matching public cache and is audited.
 * Nothing that bookings refer to is deleted: items, cities and centres are deactivated instead.
 */
@Service
@RequiredArgsConstructor
public class AdminCatalogService {

    private final CatalogItemRepository items;
    private final CityRepository cities;
    private final CentreRepository centres;
    private final AuditService audit;

    // ---- items ----

    @Transactional(readOnly = true)
    public PageDto<AdminCatalogItemDto> items(String kind, Boolean active, String q, int page, int size) {
        String like = q == null || q.isBlank() ? null : "%" + q.trim().toLowerCase(Locale.ROOT) + "%";
        return PageDto.of(items.search(kind, active, like, PageRequest.of(page, size)), AdminCatalogItemDto::from);
    }

    @Transactional(readOnly = true)
    public AdminCatalogItemDto item(String id) {
        return AdminCatalogItemDto.from(loadItem(id));
    }

    @CacheEvict(value = CacheConfig.CATALOG, allEntries = true)
    @Transactional
    public AdminCatalogItemDto createItem(CurrentStaff actor, CatalogItemRequest req) {
        String id = ("test".equals(req.kind()) ? "t-" : "p-") + req.slug();
        if (items.existsById(id) || items.existsByKindAndSlugAndIdNot(req.kind(), req.slug(), id)) {
            throw BusinessRuleException.conflict("SLUG_TAKEN", "A " + req.kind() + " with the slug " + req.slug() + " already exists.");
        }
        CatalogItem i = new CatalogItem(id);
        apply(i, req);
        AdminCatalogItemDto after = AdminCatalogItemDto.from(items.saveAndFlush(i));
        audit.record(actor, "catalog.create", "catalog_item", id, null, after.item());
        return after;
    }

    /** The kind can't change (it is part of the id); the slug can. */
    @CacheEvict(value = CacheConfig.CATALOG, allEntries = true)
    @Transactional
    public AdminCatalogItemDto updateItem(CurrentStaff actor, String id, CatalogItemRequest req) {
        CatalogItem i = loadItem(id);
        if (!i.getKind().equals(req.kind())) throw BusinessRuleException.unprocessable("The kind of an item can't be changed.");
        if (items.existsByKindAndSlugAndIdNot(req.kind(), req.slug(), id)) {
            throw BusinessRuleException.conflict("SLUG_TAKEN", "A " + req.kind() + " with the slug " + req.slug() + " already exists.");
        }
        AdminCatalogItemDto before = AdminCatalogItemDto.from(i);
        apply(i, req);
        AdminCatalogItemDto after = AdminCatalogItemDto.from(items.saveAndFlush(i));
        audit.record(actor, "catalog.update", "catalog_item", id, before, after);
        return after;
    }

    /** Only items that were never booked can be deleted; others are deactivated (active=false). */
    @CacheEvict(value = CacheConfig.CATALOG, allEntries = true)
    @Transactional
    public void deleteItem(CurrentStaff actor, String id) {
        CatalogItem i = loadItem(id);
        if (items.timesBooked(id) > 0) {
            throw BusinessRuleException.conflict("ITEM_IN_USE", "This item has been booked, so it can't be deleted. Deactivate it instead.");
        }
        audit.record(actor, "catalog.delete", "catalog_item", id, AdminCatalogItemDto.from(i), null);
        items.delete(i);
    }

    private void apply(CatalogItem i, CatalogItemRequest req) {
        if (req.price().compareTo(req.mrp()) > 0) throw BusinessRuleException.unprocessable("The price can't be above the MRP.");
        List<String> systems = orEmpty(req.systems()), conditions = orEmpty(req.conditions()), audience = orEmpty(req.audience());
        Categories.check("systems", systems, Categories.SYSTEMS);
        Categories.check("conditions", conditions, Categories.CONDITIONS);
        Categories.check("audience", audience, Categories.AUDIENCES);
        List<ParameterGroup> groups = req.groups() == null ? List.of() : req.groups();
        for (ParameterGroup g : groups) {
            if (g.name() == null || g.name().isBlank() || g.parameters() == null || g.parameters().isEmpty()) {
                throw BusinessRuleException.unprocessable("Every parameter group needs a name and at least one parameter.");
            }
        }
        int listed = groups.stream().mapToInt(g -> g.parameters().size()).sum();
        i.setKind(req.kind());
        i.setSlug(req.slug());
        i.setName(req.name().trim());
        i.setDescription(req.description().trim());
        i.setMrp(req.mrp());
        i.setPrice(req.price());
        i.setParameterCount(req.parameterCount() != null ? req.parameterCount() : listed);
        i.setGroups(new ArrayList<>(groups));
        i.setTatHours(req.tatHours());
        i.setSamples(orEmpty(req.samples()));
        i.setFastingHours(req.fastingHours());
        i.setSystems(systems);
        i.setConditions(conditions);
        i.setAudience(audience);
        i.setWhoShouldTake(orEmpty(req.whoShouldTake()));
        i.setPreparation(orEmpty(req.preparation()));
        i.setPopular(req.popular());
        i.setSeasonal(req.seasonal());
        i.setFeatured(req.featured());
        i.setBadge(req.badge() == null || req.badge().isBlank() ? null : req.badge().trim());
        i.setRating(req.rating() != null ? req.rating() : (i.getRating() != null ? i.getRating() : new BigDecimal("4.8")));
        i.setSortOrder(req.sortOrder());
        i.setActive(req.active());
    }

    private CatalogItem loadItem(String id) {
        return items.findById(id).orElseThrow(() -> NotFoundException.of("Catalog item", id));
    }

    // ---- cities ----

    @Transactional(readOnly = true)
    public List<AdminCityDto> cities() {
        return cities.findAllByOrderBySortOrder().stream().map(AdminCityDto::from).toList();
    }

    @CacheEvict(value = {CacheConfig.CITIES, CacheConfig.CENTRES}, allEntries = true)
    @Transactional
    public AdminCityDto saveCity(CurrentStaff actor, String slug, CityRequest req, boolean create) {
        if (!slug.equals(req.slug())) throw BusinessRuleException.unprocessable("The slug in the URL and the body differ.");
        City c = cities.findById(slug).orElse(null);
        if (create && c != null) throw BusinessRuleException.conflict("SLUG_TAKEN", "The city " + slug + " already exists.");
        if (!create && c == null) throw NotFoundException.of("City", slug);
        AdminCityDto before = c == null ? null : AdminCityDto.from(c);
        if (c == null) c = new City(slug);
        c.setName(req.name().trim());
        c.setAreas(orEmpty(req.areas()));
        c.setPincodePrefixes(orEmpty(req.pincodePrefixes()));
        c.setSortOrder(req.sortOrder());
        c.setActive(req.active());
        AdminCityDto after = AdminCityDto.from(cities.saveAndFlush(c));
        audit.record(actor, create ? "city.create" : "city.update", "city", slug, before, after);
        return after;
    }

    // ---- centres ----

    @Transactional(readOnly = true)
    public List<AdminCentreDto> centres(String city) {
        List<Centre> found = city == null ? centres.findAllByOrderByCitySlugAscSortOrderAsc() : centres.findByCitySlugOrderBySortOrder(city);
        return found.stream().map(AdminCentreDto::from).toList();
    }

    @CacheEvict(value = CacheConfig.CENTRES, allEntries = true)
    @Transactional
    public AdminCentreDto saveCentre(CurrentStaff actor, String id, CentreRequest req, boolean create) {
        if (!id.equals(req.id())) throw BusinessRuleException.unprocessable("The id in the URL and the body differ.");
        if (!cities.existsById(req.city())) throw BusinessRuleException.unprocessable("Unknown city: " + req.city());
        Centre c = centres.findById(id).orElse(null);
        if (create && c != null) throw BusinessRuleException.conflict("ID_TAKEN", "The centre " + id + " already exists.");
        if (!create && c == null) throw NotFoundException.of("Centre", id);
        AdminCentreDto before = c == null ? null : AdminCentreDto.from(c);
        if (c == null) c = new Centre(id);
        c.setCitySlug(req.city());
        c.setName(req.name().trim());
        c.setAddress(req.address().trim());
        c.setArea(req.area().trim());
        c.setTimings(req.timings().trim());
        c.setPhone(req.phone().trim());
        c.setDistanceKm(req.distanceKm() != null ? req.distanceKm() : BigDecimal.ZERO);
        c.setRating(req.rating() != null ? req.rating() : new BigDecimal("4.8"));
        c.setFacilities(orEmpty(req.facilities()));
        c.setSortOrder(req.sortOrder());
        c.setActive(req.active());
        AdminCentreDto after = AdminCentreDto.from(centres.saveAndFlush(c));
        audit.record(actor, create ? "centre.create" : "centre.update", "centre", id, before, after);
        return after;
    }

    private static List<String> orEmpty(List<String> list) {
        return list == null ? new ArrayList<>() : new ArrayList<>(list.stream().map(String::trim).toList());
    }
}
