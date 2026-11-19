package com.healthapp.controller;

import java.util.List;
import java.util.UUID;

import com.healthapp.dto.AccountDtos.AddressDto;
import com.healthapp.dto.AccountDtos.AddressRequest;
import com.healthapp.dto.AccountDtos.PatientDto;
import com.healthapp.dto.AccountDtos.PatientRequest;
import com.healthapp.dto.AccountDtos.Saved;
import com.healthapp.service.AddressService;
import com.healthapp.service.PatientService;
import com.healthapp.util.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * The signed-in user's family members and addresses. Writes are idempotent PUTs to a client-chosen UUID,
 * so the app can show a new entry immediately and safely retry. Other users' records always look like 404.
 */
@Tag(name = "Account", description = "Family members and saved addresses of the signed-in user")
@RestController
@RequestMapping("/api/me")
@RequiredArgsConstructor
public class AccountController {

    private final PatientService patients;
    private final AddressService addresses;

    @GetMapping("/patients")
    public List<PatientDto> patients(@AuthenticationPrincipal Jwt jwt) {
        return patients.list(CurrentUser.id(jwt));
    }

    @Operation(summary = "Create (201) or update (200) a family member")
    @PutMapping("/patients/{id}")
    public ResponseEntity<PatientDto> savePatient(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
                                                  @Valid @RequestBody PatientRequest req) {
        return respond(patients.upsert(CurrentUser.id(jwt), id, req));
    }

    @DeleteMapping("/patients/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletePatient(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        patients.delete(CurrentUser.id(jwt), id);
    }

    @GetMapping("/addresses")
    public List<AddressDto> addresses(@AuthenticationPrincipal Jwt jwt) {
        return addresses.list(CurrentUser.id(jwt));
    }

    @Operation(summary = "Create (201) or update (200) an address; the pincode must be serviceable")
    @PutMapping("/addresses/{id}")
    public ResponseEntity<AddressDto> saveAddress(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
                                                  @Valid @RequestBody AddressRequest req) {
        return respond(addresses.upsert(CurrentUser.id(jwt), id, req));
    }

    @DeleteMapping("/addresses/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAddress(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        addresses.delete(CurrentUser.id(jwt), id);
    }

    private static <T> ResponseEntity<T> respond(Saved<T> saved) {
        return ResponseEntity.status(saved.created() ? HttpStatus.CREATED : HttpStatus.OK).body(saved.body());
    }
}
