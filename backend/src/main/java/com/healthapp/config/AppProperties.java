package com.healthapp.config;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.ZoneId;
import java.util.List;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Typed binding for the {@code app.*} block in application.yml. */
@ConfigurationProperties(prefix = "app")
public record AppProperties(Cors cors, Jwt jwt, Otp otp, Slots slots, Pricing pricing, Bookings bookings, Reports reports, Admin admin,
                            Dev dev) {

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

    /**
     * Slot calendar rules. {@code expressHours} is "from-to" (local hours, end exclusive).
     */
    public record Slots(ZoneId zone, Duration minLead, int maxDays, int expressCapacity, String expressHours) {

        public int expressFromHour() {
            return Integer.parseInt(expressHours.split("-")[0].trim());
        }

        public int expressToHour() {
            return Integer.parseInt(expressHours.split("-")[1].trim());
        }
    }

    /** Home collection is free at or above the threshold, otherwise the fee applies. */
    public record Pricing(BigDecimal freeCollectionThreshold, BigDecimal collectionFee) {}

    /** Reschedule/cancel are allowed until {@code changeCutoff} before the slot starts. */
    public record Bookings(Duration changeCutoff) {}

    /** Development helpers; all off by default. */
    /** Uploaded report PDFs: where they are kept and the largest accepted file. */
    public record Reports(java.nio.file.Path storageDir, org.springframework.util.unit.DataSize maxSize) {}

    /** Phones that become ADMIN when they sign in (bootstrap for the first admins). */
    public record Admin(List<String> phones) {
        public Admin {
            phones = phones == null ? List.of() : phones.stream().map(String::trim).filter(p -> !p.isEmpty()).toList();
        }
    }

    /** DEV ONLY switches that stand in for the ops team and the lab. */
    public record Dev(boolean autoAssign, Duration autoAssignDelay, boolean simulateLab, Duration labStep) {}
}
