package com.healthapp.util;

import java.util.Collection;
import java.util.List;
import java.util.Set;

import com.healthapp.exception.BusinessRuleException;

/**
 * The browse-category slugs a catalog item may be tagged with. Must stay in sync with the CHECK constraints in
 * V5__categories_to_frontend.sql and with frontend/src/app/core/config/categories.ts.
 */
public final class Categories {

    public static final Set<String> SYSTEMS = Set.of("blood", "heart", "kidney", "liver", "thyroid", "hormones", "nutrition", "bone",
        "immunity", "diabetes", "gut", "cancer");
    public static final Set<String> CONDITIONS = Set.of("diabetes", "fever", "thyroid-disorder", "pcod", "hypertension", "fatigue",
        "joint-pain", "allergy");
    public static final Set<String> AUDIENCES = Set.of("women", "men", "seniors", "kids");

    private Categories() {}

    public static void check(String field, Collection<String> values, Set<String> allowed) {
        List<String> unknown = values.stream().filter(v -> !allowed.contains(v)).toList();
        if (!unknown.isEmpty()) {
            throw BusinessRuleException.unprocessable("Unknown " + field + ": " + String.join(", ", unknown)
                + ". Allowed: " + String.join(", ", allowed.stream().sorted().toList()) + ".");
        }
    }
}
