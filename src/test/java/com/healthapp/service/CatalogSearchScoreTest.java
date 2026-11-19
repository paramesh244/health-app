package com.healthapp.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.List;

import com.healthapp.dto.CatalogDtos.CatalogItemDto;
import com.healthapp.dto.ParameterGroup;
import org.junit.jupiter.api.Test;

/** Pure unit tests (no DB) for the scoring rules shared with the frontend's mock search. */
class CatalogSearchScoreTest {

    private static CatalogItemDto item(String name, List<String> systems, List<String> params, int mrp, int price) {
        return new CatalogItemDto("t-x", "x", "test", name, "", BigDecimal.valueOf(mrp), BigDecimal.valueOf(price), params.size(),
            List.of(new ParameterGroup(name, params)), 6, List.of("Blood"), 0, systems, List.of(), List.of(), List.of(),
            List.of(), false, false, false, null, null, 0);
    }

    @Test
    void scoresByMatchStrength() {
        CatalogItemDto cbc = item("Complete Blood Count (CBC)", List.of("blood"), List.of("Haemoglobin"), 550, 349);
        assertThat(CatalogService.score(cbc, "complete")).isEqualTo(100);  // name prefix
        assertThat(CatalogService.score(cbc, "cbc")).isEqualTo(80);        // word prefix after "("
        assertThat(CatalogService.score(cbc, "lete")).isEqualTo(60);       // name contains
        assertThat(CatalogService.score(cbc, "bloo")).isEqualTo(80);       // word prefix beats system match
        assertThat(CatalogService.score(cbc, "haemo")).isEqualTo(20);      // parameter
        assertThat(CatalogService.score(cbc, "thyroid")).isZero();
    }

    @Test
    void matchesSystemsWhenNameDoesNot() {
        CatalogItemDto lipid = item("Lipid Profile", List.of("heart"), List.of("HDL"), 713, 499);
        assertThat(CatalogService.score(lipid, "hear")).isEqualTo(40);
    }

    @Test
    void discountPercentRoundsLikeTheFrontend() {
        assertThat(CatalogService.discountPercent(item("a", List.of(), List.of(), 550, 349))).isEqualTo(37);
        assertThat(CatalogService.discountPercent(item("b", List.of(), List.of(), 100, 100))).isZero();
    }
}
