package com.healthapp.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import com.healthapp.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

/** Who may do what: SUPER_ADMIN everything; ADMIN everything except the catalog, admin accounts and the audit log. */
class AdminAccessApiTest extends IntegrationTest {

    private static final List<String> SUPER_ADMIN_ONLY = List.of("/api/admin/catalog/items", "/api/admin/cities", "/api/admin/centres",
        "/api/admin/admins", "/api/admin/audit");
    private static final List<String> ADMIN_AREAS = List.of("/api/admin/bookings", "/api/admin/emedics", "/api/admin/coupons",
        "/api/admin/slots/templates", "/api/admin/slots/blackouts", "/api/admin/customers", "/api/admin/stats");

    @Test
    void superAdminHasFullAccess() throws Exception {
        for (String url : concat(SUPER_ADMIN_ONLY, ADMIN_AREAS)) {
            mvc.perform(get(url).header(HttpHeaders.AUTHORIZATION, superAdminBearer())).andExpect(status().isOk());
        }
    }

    @Test
    void adminHasEverythingButTheCatalogAdminsAndAudit() throws Exception {
        String admin = adminBearer();
        for (String url : ADMIN_AREAS) mvc.perform(get(url).header(HttpHeaders.AUTHORIZATION, admin)).andExpect(status().isOk());
        for (String url : SUPER_ADMIN_ONLY) {
            mvc.perform(get(url).header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.message").value("You don't have access to this."));
        }
        // writes too
        mvc.perform(put("/api/admin/catalog/items/t-lipid-profile").header(HttpHeaders.AUTHORIZATION, admin)
            .contentType(MediaType.APPLICATION_JSON).content("{}")).andExpect(status().isForbidden());
        mvc.perform(post("/api/admin/admins").header(HttpHeaders.AUTHORIZATION, admin)
            .contentType(MediaType.APPLICATION_JSON).content("{}")).andExpect(status().isForbidden());
        // nobody gets in without a token
        mvc.perform(get("/api/admin/stats")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/emedic/bookings")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/emedic/bookings").header(HttpHeaders.AUTHORIZATION, admin)).andExpect(status().isForbidden());
    }

    @Test
    void superAdminManagesAdminsButNeverLocksEveryoneOut() throws Exception {
        String root = superAdminBearer();
        String rootId = JsonPath.read(mvc.perform(get("/api/staff/me").header(HttpHeaders.AUTHORIZATION, root))
            .andReturn().getResponse().getContentAsString(), "$.id");

        // can't demote or disable yourself
        mvc.perform(put("/api/admin/admins/" + rootId).header(HttpHeaders.AUTHORIZATION, root).contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Super admin\",\"role\":\"ADMIN\",\"active\":true}"))
            .andExpect(status().isUnprocessableContent())
            .andExpect(jsonPath("$.message").value("You can't disable or demote your own account."));

        // a second super admin can be created, and demoted again, because root remains
        String other = newStaff("SUPER_ADMIN");
        mvc.perform(get("/api/admin/catalog/items").header(HttpHeaders.AUTHORIZATION, other)).andExpect(status().isOk());
        String otherId = JsonPath.read(mvc.perform(get("/api/staff/me").header(HttpHeaders.AUTHORIZATION, other))
            .andReturn().getResponse().getContentAsString(), "$.id");
        mvc.perform(put("/api/admin/admins/" + otherId).header(HttpHeaders.AUTHORIZATION, root).contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Now an admin\",\"role\":\"ADMIN\",\"active\":true}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.role").value("ADMIN"));

        // duplicate usernames and weak passwords are refused
        mvc.perform(post("/api/admin/admins").header(HttpHeaders.AUTHORIZATION, root).contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"Root\",\"name\":\"Copy\",\"role\":\"ADMIN\",\"password\":\"Temp-pass-001\"}"))
            .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("USERNAME_TAKEN"));
        mvc.perform(post("/api/admin/admins").header(HttpHeaders.AUTHORIZATION, root).contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"" + newUsername("weak") + "\",\"name\":\"Weak\",\"role\":\"ADMIN\",\"password\":\"password\"}"))
            .andExpect(status().isUnprocessableContent());
        mvc.perform(post("/api/admin/admins").header(HttpHeaders.AUTHORIZATION, root).contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"x\",\"name\":\"Bad\",\"role\":\"EMEDIC\",\"password\":\"Temp-pass-001\"}"))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.fieldErrors.username").exists())
            .andExpect(jsonPath("$.fieldErrors.role").exists());

        // all of it is in the audit log, with who did it
        mvc.perform(get("/api/admin/audit?entity=staff_account&entityId=" + otherId).header(HttpHeaders.AUTHORIZATION, root))
            .andExpect(jsonPath("$.items[0].action").value("admin.update"))
            .andExpect(jsonPath("$.items[0].staffUsername").value(ROOT))
            .andExpect(jsonPath("$.items[0].before.role").value("SUPER_ADMIN"))
            .andExpect(jsonPath("$.items[0].after.role").value("ADMIN"))
            .andExpect(jsonPath("$.items[1].action").value("admin.create"));
    }

    private static List<String> concat(List<String> a, List<String> b) {
        return java.util.stream.Stream.concat(a.stream(), b.stream()).toList();
    }
}
