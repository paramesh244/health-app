package com.healthapp.util;

import java.util.UUID;

import com.healthapp.service.TokenService;
import org.springframework.security.oauth2.jwt.Jwt;

/** The signed-in staff member, read from their access token. */
public record CurrentStaff(UUID id, String username, String role) {

    public static CurrentStaff of(Jwt jwt) {
        return new CurrentStaff(UUID.fromString(jwt.getSubject()), jwt.getClaimAsString(TokenService.USERNAME),
            jwt.getClaimAsString(TokenService.ROLE));
    }
}
