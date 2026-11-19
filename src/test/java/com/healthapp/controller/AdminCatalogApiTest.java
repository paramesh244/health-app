package com.healthapp.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.healthapp.support.ReportFixtures;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

/** SUPER_ADMIN catalog management: changes show up in the public API at once (caches cleared) and are audited. */
class AdminCatalogApiTest extends ReportFixtures {

    private static String item(String slug, int mrp, int price, String systems, boolean active) {
        return """
            {"kind":"test","slug":"%s","name":"Ferritin Plus","description":"Iron stores check.","mrp":%d,"price":%d,
             "groups":[{"name":"Iron","parameters":["Ferritin","Serum Iron"]}],"tatHours":24,"samples":["Blood"],"fastingHours":0,
             "systems":%s,"conditions":["fatigue"],"audience":["women"],"whoShouldTake":["Feeling tired"],"preparation":[],
             "popular":false,"seasonal":false,"featured":false,"badge":"New","sortOrder":500,"active":%s}"""
            .formatted(slug, mrp, price, systems, active);
    }

    private ResultActions send(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder req, String body) throws Exception {
        return mvc.perform(req.header(HttpHeaders.AUTHORIZATION, superAdminBearer()).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    @Test
    void createUpdateDeactivateAndDeleteAnItem() throws Exception {
        String slug = "ferritin-plus-" + (System.nanoTime() % 100000);
        String id = "t-" + slug;

        send(post("/api/admin/catalog/items"), item(slug, 900, 600, "[\"blood\",\"nutrition\"]", true))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.item.id").value(id))
            .andExpect(jsonPath("$.item.parameterCount").value(2))
            .andExpect(jsonPath("$.active").value(true));
        mvc.perform(get("/api/catalog/test/" + slug)).andExpect(status().isOk()).andExpect(jsonPath("$.price").value(600.0));
        send(post("/api/admin/catalog/items"), item(slug, 900, 600, "[\"blood\"]", true))
            .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("SLUG_TAKEN"));

        // new price is live for customers straight away
        send(put("/api/admin/catalog/items/" + id), item(slug, 900, 549, "[\"blood\"]", true))
            .andExpect(status().isOk()).andExpect(jsonPath("$.item.price").value(549.0));
        mvc.perform(get("/api/catalog/test/" + slug)).andExpect(jsonPath("$.price").value(549.0));

        // deactivated items disappear from the shop but stay in the admin list
        send(put("/api/admin/catalog/items/" + id), item(slug, 900, 549, "[\"blood\"]", false)).andExpect(status().isOk());
        mvc.perform(get("/api/catalog/test/" + slug)).andExpect(status().isNotFound());
        mvc.perform(get("/api/admin/catalog/items?active=false&q=" + slug).header(HttpHeaders.AUTHORIZATION, superAdminBearer()))
            .andExpect(jsonPath("$.total").value(1)).andExpect(jsonPath("$.items[0].item.id").value(id));

        // audited with before/after
        mvc.perform(get("/api/admin/audit?entity=catalog_item&entityId=" + id).header(HttpHeaders.AUTHORIZATION, superAdminBearer()))
            .andExpect(jsonPath("$.total").value(3))
            .andExpect(jsonPath("$.items[1].action").value("catalog.update"))
            .andExpect(jsonPath("$.items[1].before.item.price").value(600))
            .andExpect(jsonPath("$.items[1].after.item.price").value(549));

        // never booked → can be deleted
        mvc.perform(delete("/api/admin/catalog/items/" + id).header(HttpHeaders.AUTHORIZATION, superAdminBearer()))
            .andExpect(status().isNoContent());
        mvc.perform(get("/api/admin/catalog/items/" + id).header(HttpHeaders.AUTHORIZATION, superAdminBearer())).andExpect(status().isNotFound());
    }

    @Test
    void refusesBadItemsAndDeletingBookedOnes() throws Exception {
        String slug = "bad-item-" + (System.nanoTime() % 100000);
        send(post("/api/admin/catalog/items"), item(slug, 500, 600, "[\"blood\"]", true))
            .andExpect(status().isUnprocessableContent()).andExpect(jsonPath("$.message").value("The price can't be above the MRP."));
        send(post("/api/admin/catalog/items"), item(slug, 900, 600, "[\"brain\"]", true))
            .andExpect(status().isUnprocessableContent())
            .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.startsWith("Unknown systems: brain.")));
        send(post("/api/admin/catalog/items"), item("Bad Slug", 900, 600, "[]", true))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.slug").exists());

        // a booked item can only be deactivated
        customerWithBooking(6, 0);
        mvc.perform(delete("/api/admin/catalog/items/p-full-body-essential").header(HttpHeaders.AUTHORIZATION, superAdminBearer()))
            .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("ITEM_IN_USE"));
    }

    @Test
    void citiesAndCentres() throws Exception {
        String slug = "mysuru-" + (System.nanoTime() % 100000);
        String city = """
            {"slug":"%s","name":"Mysuru","areas":["Gokulam"],"pincodePrefixes":["5700"],"sortOrder":90,"active":true}""".formatted(slug);
        send(post("/api/admin/cities"), city).andExpect(status().isCreated()).andExpect(jsonPath("$.slug").value(slug));
        mvc.perform(get("/api/cities")).andExpect(jsonPath("$[?(@.slug == '" + slug + "')].name").value(org.hamcrest.Matchers.contains("Mysuru")));
        mvc.perform(get("/api/serviceability?pincode=570002")).andExpect(jsonPath("$.serviceable").value(true));

        String centre = """
            {"id":"c-%s","city":"%s","name":"Gokulam Centre","address":"12 Main Rd","area":"Gokulam","timings":"7 AM – 7 PM",
             "phone":"+91 80 4000 1234","facilities":["Parking"],"sortOrder":1,"active":true}""".formatted(slug, slug);
        send(post("/api/admin/centres"), centre).andExpect(status().isCreated());
        mvc.perform(get("/api/centres?city=" + slug)).andExpect(jsonPath("$[0].name").value("Gokulam Centre"));
        send(put("/api/admin/centres/c-" + slug), centre.replace("\"active\":true", "\"active\":false")).andExpect(status().isOk());
        mvc.perform(get("/api/centres?city=" + slug)).andExpect(jsonPath("$.length()").value(0));
        send(post("/api/admin/centres"), centre.replace("\"city\":\"" + slug + "\"", "\"city\":\"atlantis\""))
            .andExpect(status().isUnprocessableContent());
        send(put("/api/admin/cities/" + slug), city.replace("\"active\":true", "\"active\":false")).andExpect(status().isOk());
        mvc.perform(get("/api/serviceability?pincode=570002")).andExpect(jsonPath("$.serviceable").value(false));
    }
}
