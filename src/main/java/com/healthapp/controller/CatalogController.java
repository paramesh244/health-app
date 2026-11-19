package com.healthapp.controller;

import java.util.List;

import com.healthapp.dto.CatalogDtos.CatalogItemDto;
import com.healthapp.dto.CatalogDtos.CatalogQuery;
import com.healthapp.service.CatalogService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Catalog", description = "Lab tests and health packages (public)")
@RestController
@RequestMapping("/api/catalog")
@RequiredArgsConstructor
public class CatalogController {

    private final CatalogService catalog;

    @Operation(summary = "List and filter tests/packages")
    @GetMapping
    public List<CatalogItemDto> list(@Valid @ModelAttribute CatalogQuery query) {
        return catalog.list(query);
    }

    @Operation(summary = "Ranked typeahead search")
    @GetMapping("/search")
    public List<CatalogItemDto> search(@RequestParam(defaultValue = "") String q,
                                       @RequestParam(defaultValue = "8") @Min(1) @Max(50) int limit) {
        return catalog.search(q, limit);
    }

    @GetMapping("/featured")
    public List<CatalogItemDto> featured() {
        return catalog.featuredPackages();
    }

    @GetMapping("/popular")
    public List<CatalogItemDto> popular() {
        return catalog.popularTests();
    }

    @GetMapping("/seasonal")
    public List<CatalogItemDto> seasonal() {
        return catalog.seasonal();
    }

    @Operation(summary = "One item by kind and slug")
    @GetMapping("/{kind}/{slug}")
    public CatalogItemDto get(@PathVariable @Pattern(regexp = "test|package", message = "must be 'test' or 'package'") String kind,
                              @PathVariable String slug) {
        return catalog.get(kind, slug);
    }

    @Operation(summary = "Items related to the given item (shared body system, most booked first)")
    @GetMapping("/items/{id}/related")
    public List<CatalogItemDto> related(@PathVariable String id,
                                        @RequestParam(defaultValue = "4") @Min(1) @Max(20) int limit) {
        return catalog.related(id, limit);
    }
}
