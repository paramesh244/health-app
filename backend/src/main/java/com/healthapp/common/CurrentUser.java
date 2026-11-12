package com.healthapp.common;

import java.util.UUID;

import org.springframework.security.oauth2.jwt.Jwt;

/** Reads the signed-in user's id from the access token ({@code sub} claim). */
public final class CurrentUser {

    private CurrentUser() {}

    public static UUID id(Jwt jwt) {
        return UUID.fromString(jwt.getSubject());
    }
}
