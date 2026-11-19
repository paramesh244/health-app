package com.healthapp.controller;

import com.healthapp.dto.UserDto;
import com.healthapp.service.ProfileService;
import com.healthapp.util.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Me", description = "The signed-in user's profile")
@RestController
@RequestMapping("/api/me")
@RequiredArgsConstructor
public class MeController {

    /** Fields left out (null) are not changed; an empty email clears it. */
    public record UpdateProfileRequest(
        @Size(min = 2, max = 100, message = "Enter your full name") String name,
        @Email(message = "Enter a valid email address") @Size(max = 254) String email) {}

    private final ProfileService profiles;

    @GetMapping
    public UserDto me(@AuthenticationPrincipal Jwt jwt) {
        return profiles.get(CurrentUser.id(jwt));
    }

    @Operation(summary = "Update name and/or email")
    @PatchMapping
    public UserDto update(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody UpdateProfileRequest req) {
        return profiles.update(CurrentUser.id(jwt), req.name(), req.email());
    }
}
