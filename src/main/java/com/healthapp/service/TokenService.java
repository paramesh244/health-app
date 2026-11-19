package com.healthapp.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;

import com.healthapp.config.AppProperties;
import com.healthapp.entity.AppUser;
import com.healthapp.entity.RefreshToken;
import com.healthapp.exception.BusinessRuleException;
import com.healthapp.repository.RefreshTokenRepository;
import com.healthapp.repository.UserRepository;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Short-lived JWT access tokens plus rotating, revocable refresh tokens. */
@Service
public class TokenService {

    public record Tokens(String accessToken, String refreshToken, long expiresIn, AppUser user) {}

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String SESSION_EXPIRED = "Your session has expired. Please log in again.";

    private final JwtEncoder jwtEncoder;
    private final RefreshTokenRepository refreshTokens;
    private final UserRepository users;
    private final AppProperties.Jwt jwt;
    private final Clock clock;

    TokenService(JwtEncoder jwtEncoder, RefreshTokenRepository refreshTokens, UserRepository users, AppProperties props, Clock clock) {
        this.jwtEncoder = jwtEncoder;
        this.refreshTokens = refreshTokens;
        this.users = users;
        this.jwt = props.jwt();
        this.clock = clock;
    }

    @Transactional
    public Tokens issue(AppUser user) {
        Instant now = clock.instant();
        JwtClaimsSet claims = JwtClaimsSet.builder()
            .issuer(jwt.issuer())
            .subject(user.getId().toString())
            .issuedAt(now)
            .expiresAt(now.plus(jwt.accessTtl()))
            .claim("role", user.getRole())
            .build();
        String access = jwtEncoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();

        byte[] raw = new byte[32];
        RANDOM.nextBytes(raw);
        String refresh = Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
        refreshTokens.save(new RefreshToken(user.getId(), sha256(refresh), now.plus(jwt.refreshTtl()), now));
        return new Tokens(access, refresh, jwt.accessTtl().toSeconds(), user);
    }

    /** Exchanges a refresh token for a new pair. Presenting an already-rotated token revokes all of the user's sessions. */
    @Transactional(noRollbackFor = BusinessRuleException.class)
    public Tokens refresh(String rawRefreshToken) {
        Instant now = clock.instant();
        RefreshToken token = refreshTokens.findByTokenHash(sha256(rawRefreshToken))
            .orElseThrow(() -> BusinessRuleException.unauthorized(SESSION_EXPIRED));
        if (token.getRevokedAt() != null) {
            refreshTokens.revokeAllForUser(token.getUserId(), now); // likely a stolen, replayed token
            throw BusinessRuleException.unauthorized(SESSION_EXPIRED);
        }
        if (now.isAfter(token.getExpiresAt())) throw BusinessRuleException.unauthorized(SESSION_EXPIRED);
        token.setRevokedAt(now);
        AppUser user = users.findById(token.getUserId()).orElseThrow(() -> BusinessRuleException.unauthorized(SESSION_EXPIRED));
        return issue(user);
    }

    @Transactional
    public void revoke(String rawRefreshToken) {
        refreshTokens.findByTokenHash(sha256(rawRefreshToken))
            .filter(t -> t.getRevokedAt() == null)
            .ifPresent(t -> t.setRevokedAt(clock.instant()));
    }

    private static String sha256(String value) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
