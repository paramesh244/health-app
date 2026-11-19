package com.healthapp.service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.function.Predicate;
import java.util.regex.Pattern;
import java.util.stream.Stream;

import com.healthapp.dto.CatalogDtos.CatalogItemDto;
import com.healthapp.dto.CatalogDtos.CatalogQuery;
import com.healthapp.entity.CatalogItem;
import com.healthapp.exception.NotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * Catalog browsing, filtering and search. A port of the frontend's mock CatalogService so both modes
 * return the same results; it works on the cached in-memory catalog, which is fine for hundreds of items.
 * If the catalog grows into the thousands, move filtering and search into SQL.
 */
@Service
@RequiredArgsConstructor
public class CatalogService {

    private static final Pattern WORD_SPLIT = Pattern.compile("[\\s(—-]+", Pattern.UNICODE_CHARACTER_CLASS);
    private static final int FAST_REPORT_HOURS = 8;
    private static final int MAX_SEARCH_RESULTS = 100;

    private final CatalogStore store;

    public List<CatalogItemDto> list(CatalogQuery q) {
        List<CatalogItemDto> items = isBlank(q.q()) ? store.activeItems() : search(q.q(), MAX_SEARCH_RESULTS);
        Stream<CatalogItemDto> s = items.stream();
        if (q.kind() != null) s = s.filter(i -> i.kind().equals(q.kind()));
        if (!isBlank(q.system())) s = s.filter(i -> i.systems().contains(q.system()));
        if (!isBlank(q.condition())) s = s.filter(i -> i.conditions().contains(q.condition()));
        if (q.audience() != null) s = s.filter(i -> i.audience().contains(q.audience()));
        if (q.maxPrice() != null && q.maxPrice().signum() > 0) s = s.filter(i -> i.price().compareTo(q.maxPrice()) <= 0);
        if (Boolean.TRUE.equals(q.noFasting())) s = s.filter(i -> i.fastingHours() == 0);
        if (Boolean.TRUE.equals(q.fastReports())) s = s.filter(i -> i.tatHours() <= FAST_REPORT_HOURS);

        Comparator<CatalogItemDto> order = switch (q.sort() == null ? "" : q.sort()) {
            case "price-asc" -> Comparator.comparing(CatalogItemDto::price);
            case "price-desc" -> Comparator.comparing(CatalogItemDto::price).reversed();
            case "tat" -> Comparator.comparingInt(CatalogItemDto::tatHours);
            case "discount" -> Comparator.comparingInt(CatalogService::discountPercent).reversed();
            case "popular" -> Comparator.comparingInt(CatalogItemDto::bookings).reversed();
            default -> null;
        };
        return order == null ? s.toList() : s.sorted(order).toList(); // sorted() is stable, like Array.sort
    }

    public CatalogItemDto get(String kind, String slug) {
        return store.activeItems().stream()
            .filter(i -> i.kind().equals(kind) && i.slug().equals(slug))
            .findFirst()
            .orElseThrow(() -> NotFoundException.of("Catalog item", kind + "/" + slug));
    }

    public CatalogItemDto getById(String id) {
        return store.activeItems().stream()
            .filter(i -> i.id().equals(id))
            .findFirst()
            .orElseThrow(() -> NotFoundException.of("Catalog item", id));
    }

    public List<CatalogItemDto> featuredPackages() {
        return where(i -> i.kind().equals(CatalogItem.KIND_PACKAGE) && i.featured());
    }

    public List<CatalogItemDto> popularTests() {
        return where(i -> i.kind().equals(CatalogItem.KIND_TEST) && i.popular());
    }

    public List<CatalogItemDto> seasonal() {
        return where(CatalogItemDto::seasonal);
    }

    /** Other items sharing a body system, most booked first. */
    public List<CatalogItemDto> related(String id, int limit) {
        CatalogItemDto item = getById(id);
        return store.activeItems().stream()
            .filter(i -> !i.id().equals(id) && i.systems().stream().anyMatch(item.systems()::contains))
            .sorted(Comparator.comparingInt(CatalogItemDto::bookings).reversed())
            .limit(limit)
            .toList();
    }

    /** Ranked typeahead search: name prefix > word prefix > name contains > system/condition > parameter. */
    public List<CatalogItemDto> search(String q, int limit) {
        String term = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
        if (term.isEmpty()) return List.of();
        record Scored(CatalogItemDto item, int score) {}
        List<Scored> scored = new ArrayList<>();
        for (CatalogItemDto item : store.activeItems()) {
            int score = score(item, term);
            if (score > 0) scored.add(new Scored(item, score));
        }
        return scored.stream()
            .sorted(Comparator.comparingInt(Scored::score).reversed()
                .thenComparing(Comparator.comparingInt((Scored sc) -> sc.item().bookings()).reversed()))
            .limit(limit)
            .map(Scored::item)
            .toList();
    }

    static int score(CatalogItemDto item, String term) {
        String name = item.name().toLowerCase(Locale.ROOT);
        if (name.startsWith(term)) return 100;
        for (String word : WORD_SPLIT.split(name)) {
            if (word.startsWith(term)) return 80;
        }
        if (name.contains(term)) return 60;
        if (item.systems().stream().anyMatch(s -> s.contains(term)) || item.conditions().stream().anyMatch(c -> c.contains(term))) {
            return 40;
        }
        boolean inParameters = item.groups().stream()
            .flatMap(g -> g.parameters().stream())
            .anyMatch(p -> p.toLowerCase(Locale.ROOT).contains(term));
        return inParameters ? 20 : 0;
    }

    /** Same rounding as discountPercent() in frontend core/utils/pricing.ts. */
    static int discountPercent(CatalogItemDto i) {
        double mrp = i.mrp().doubleValue();
        double price = i.price().doubleValue();
        return mrp > price ? (int) Math.round((mrp - price) / mrp * 100) : 0;
    }

    private List<CatalogItemDto> where(Predicate<CatalogItemDto> p) {
        return store.activeItems().stream().filter(p).toList();
    }

    private static boolean isBlank(String s) {
        return s == null || s.isBlank();
    }
}
