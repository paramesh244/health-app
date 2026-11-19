package com.healthapp.entity;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** A refresh token (stored as a SHA-256 hash). Rotated on every use; reuse of a rotated token revokes the family. */
@Entity
@Table(name = "refresh_token")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class RefreshToken {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    /** Exactly one of userId (customer) and staffId (staff account) is set. */
    private UUID userId;
    private UUID staffId;
    private String tokenHash;
    private Instant expiresAt;
    private Instant revokedAt;
    private Instant createdAt;

    public static RefreshToken forStaff(UUID staffId, String tokenHash, Instant expiresAt, Instant createdAt) {
        RefreshToken t = new RefreshToken(null, tokenHash, expiresAt, createdAt);
        t.staffId = staffId;
        return t;
    }

    public RefreshToken(UUID userId, String tokenHash, Instant expiresAt, Instant createdAt) {
        this.userId = userId;
        this.tokenHash = tokenHash;
        this.expiresAt = expiresAt;
        this.createdAt = createdAt;
    }
}
