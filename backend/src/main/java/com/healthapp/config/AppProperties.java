package com.healthapp.config;

import java.time.Duration;
import java.util.List;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Typed binding for the {@code app.*} block in application.yml. */
@ConfigurationProperties(prefix = "app")
public record AppProperties(Cors cors, Jwt jwt, Otp otp) {

    public record Cors(List<String> allowedOrigins) {}

    /** HS256 signing secret (at least 32 bytes), token issuer and lifetimes. */
    public record Jwt(String secret, String issuer, Duration accessTtl, Duration refreshTtl) {}

    /**
     * Login-code rules. {@code devCode}, when non-blank, replaces the random code (development only).
     */
    public record Otp(Duration ttl, int maxAttempts, Duration resendCooldown, int maxPerHour, String devCode) {

        public boolean hasDevCode() {
            return devCode != null && !devCode.isBlank();
        }
    }
}
