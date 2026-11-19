package com.healthapp.controller;

import java.io.IOException;
import java.util.List;
import java.util.UUID;

import com.healthapp.dto.ReportDtos.NewSection;
import com.healthapp.dto.ReportDtos.ReportFile;
import com.healthapp.dto.ReportDtos.ReportUpload;
import com.healthapp.exception.BusinessRuleException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;
import tools.jackson.core.JacksonException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

/** Turns the multipart report-upload form (admin and eMedic endpoints) into a {@link ReportUpload}. */
@Component
@RequiredArgsConstructor
class ReportUploads {

    static final String RESULTS_HELP = "Optional result values as JSON: [{\"name\":\"Lipid Profile\",\"parameters\":[{\"name\":\"HDL\","
        + "\"value\":38,\"unit\":\"mg/dL\",\"low\":40,\"high\":60,\"note\":null}]}]";

    private final JsonMapper json;

    ReportUpload build(MultipartFile file, String title, String doctor, String results, UUID uploadedBy, boolean replace) throws IOException {
        return new ReportUpload(new ReportFile(file.getOriginalFilename(), file.getBytes()), title, doctor, parse(results), uploadedBy, replace);
    }

    private List<NewSection> parse(String results) {
        if (results == null || results.isBlank()) return null;
        try {
            return json.readValue(results, new TypeReference<List<NewSection>>() {});
        } catch (JacksonException e) {
            throw BusinessRuleException.badRequest("results must be a JSON list of sections: [{\"name\": …, \"parameters\": [ … ]}]");
        }
    }
}
