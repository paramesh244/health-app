package com.healthapp.controller;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.lessThanOrEqualTo;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.healthapp.IntegrationTest;
import org.junit.jupiter.api.Test;

class CatalogApiTest extends IntegrationTest {

    @Test
    void listsWholeCatalogPackagesFirst() throws Exception {
        mvc.perform(get("/api/catalog"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(69)))
            .andExpect(jsonPath("$[0].id").value("p-full-body-essential"))
            .andExpect(jsonPath("$[0].kind").value("package"))
            .andExpect(jsonPath("$[0].groups[0].name").value("Complete Blood Count"))
            .andExpect(jsonPath("$[0].bookings").isNumber());
    }

    @Test
    void filtersAndSorts() throws Exception {
        mvc.perform(get("/api/catalog").param("kind", "test").param("sort", "price-asc"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(49)))
            .andExpect(jsonPath("$[*].kind", everyItem(is("test"))))
            .andExpect(jsonPath("$[0].name").value("Fasting Blood Sugar (FBS)"));

        mvc.perform(get("/api/catalog").param("kind", "package").param("audience", "women").param("noFasting", "true"))
            .andExpect(jsonPath("$[*].slug", contains("vitamin-check")));

        mvc.perform(get("/api/catalog").param("fastReports", "true").param("maxPrice", "500"))
            .andExpect(jsonPath("$[*].tatHours", everyItem(lessThanOrEqualTo(8))))
            .andExpect(jsonPath("$[*].price", everyItem(lessThanOrEqualTo(500.0))));
    }

    @Test
    void searchRanksNamePrefixFirst() throws Exception {
        mvc.perform(get("/api/catalog/search").param("q", "vit"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(8)))
            .andExpect(jsonPath("$[0].name").value("Vitamin & Energy Check"));

        mvc.perform(get("/api/catalog/search").param("q", "  "))
            .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void getsItemByKindAndSlug() throws Exception {
        mvc.perform(get("/api/catalog/test/lipid-profile"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.id").value("t-lipid-profile"))
            .andExpect(jsonPath("$.fastingHours").value(10))
            .andExpect(jsonPath("$.badge").doesNotExist());

        mvc.perform(get("/api/catalog/package/lipid-profile"))
            .andExpect(status().isNotFound())
            .andExpect(jsonPath("$.status").value(404));

        mvc.perform(get("/api/catalog/lab/lipid-profile"))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.fieldErrors.kind").exists());
    }

    @Test
    void relatedSharesASystemAndExcludesItself() throws Exception {
        mvc.perform(get("/api/catalog/items/t-lipid-profile/related"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(4)))
            .andExpect(jsonPath("$[*].id", not(hasItem("t-lipid-profile"))))
            .andExpect(jsonPath("$[*].systems[*]", hasItem("heart")));

        mvc.perform(get("/api/catalog/items/nope/related")).andExpect(status().isNotFound());
    }

    @Test
    void homepageShelves() throws Exception {
        mvc.perform(get("/api/catalog/featured")).andExpect(jsonPath("$[*].kind", everyItem(is("package"))));
        mvc.perform(get("/api/catalog/popular")).andExpect(jsonPath("$[*].popular", everyItem(is(true))));
        mvc.perform(get("/api/catalog/seasonal")).andExpect(jsonPath("$[*].seasonal", everyItem(is(true))));
    }

    @Test
    void categoriesAreFrontendConfigNotAnEndpoint() throws Exception {
        mvc.perform(get("/api/catalog/categories")).andExpect(status().isNotFound());
    }

    @Test
    void rejectsInvalidQueryValues() throws Exception {
        mvc.perform(get("/api/catalog").param("sort", "cheapest").param("kind", "lab"))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.fieldErrors.sort").exists())
            .andExpect(jsonPath("$.fieldErrors.kind").exists());

        mvc.perform(get("/api/catalog").param("maxPrice", "abc")).andExpect(status().isBadRequest());
    }
}
