package com.healthapp.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;

import com.healthapp.config.AppProperties;
import com.healthapp.entity.AppUser;
import com.healthapp.entity.StaffAccount;
import com.healthapp.entity.RefreshToken;
import com.healthapp.exception.BusinessRuleException;
import com.healthapp.repository.RefreshTokenRepository;
import com.healthapp.repository.StaffAccountRepository;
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

    public record StaffTokens(String accessToken, String refreshToken, long expiresIn, StaffAccount staff) {}

    /** Access-token claims: {@code role}, plus for staff {@code usr} (username) and {@code pwd_change} when the password must be changed. */
    public static final String ROLE = "role", USERNAME = "usr", PASSWORD_CHANGE = "pwd_change";

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String SESSION_EXPIRED = "Your session has expired. Please log in again.";

    private final JwtEncoder jwtEncoder;
    private final RefreshTokenRepository refreshTokens;
    private final UserRepository users;
    private final StaffAccountRepository staff;
    private final AppProperties.Jwt jwt;
    private final Clock clock;

    TokenService(JwtEncoder jwtEncoder, RefreshTokenRepository refreshTokens, UserRepository users, StaffAccountRepository staff,
                 AppProperties props, Clock clock) {
        this.jwtEncoder = jwtEncoder;
        this.refreshTokens = refreshTokens;
        this.users = users;
        this.staff = staff;
        this.jwt = props.jwt();
        this.clock = clock;
    }

    /** A customer session (role USER). */
    @Transactional
    public Tokens issue(AppUser user) {
        Instant now = clock.instant();
        JwtClaimsSet claims = claims(user.getId(), now).claim(ROLE, AppUser.ROLE_USER).build();
        String refresh = newRefreshToken();
        refreshTokens.save(new RefreshToken(user.getId(), sha256(refresh), now.plus(jwt.refreshTtl()), now));
        return new Tokens(encode(claims), refresh, jwt.accessTtl().toSeconds(), user);
    }

    /** A staff session. While the password must be changed, the token only opens /api/staff/me/** (see JwtConfig). */
    @Transactional
    public StaffTokens issue(StaffAccount account) {
        Instant now = clock.instant();
        JwtClaimsSet.Builder claims = claims(account.getId(), now).claim(ROLE, account.getRole()).claim(USERNAME, account.getUsername());
        if (account.isMustChangePassword()) claims.claim(PASSWORD_CHANGE, true);
        String refresh = newRefreshToken();
        refreshTokens.save(RefreshToken.forStaff(account.getId(), sha256(refresh), now.plus(jwt.refreshTtl()), now));
        return new StaffTokens(encode(claims.build()), refresh, jwt.accessTtl().toSeconds(), account);
    }

    private JwtClaimsSet.Builder claims(UUID subject, Instant now) {
        return JwtClaimsSet.builder().issuer(jwt.issuer()).subject(subject.toString()).issuedAt(now).expiresAt(now.plus(jwt.accessTtl()));
    }

    private String encode(JwtClaimsSet claims) {
        return jwtEncoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
    }

    private static String newRefreshToken() {
        byte[] raw = new byte[32];
        RANDOM.nextBytes(raw);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
    }

    /** Exchanges a refresh token for a new pair. Presenting an already-rotated token revokes all of the user's sessions. */
    @Transactional(noRollbackFor = BusinessRuleException.class)
    public Tokens refresh(String rawRefreshToken) {
        RefreshToken token = rotate(rawRefreshToken, false);
        AppUser user = users.findById(token.getUserId()).orElseThrow(() -> BusinessRuleException.unauthorized(SESSION_EXPIRED));
        return issue(user);
    }

    /** Same for staff; a deactivated account can't refresh. */
    @Transactional(noRollbackFor = BusinessRuleException.class)
    public StaffTokens refreshStaff(String rawRefreshToken) {
        RefreshToken token = rotate(rawRefreshToken, true);
        StaffAccount account = staff.findById(token.getStaffId()).filter(StaffAccount::isActive)
            .orElseThrow(() -> BusinessRuleException.unauthorized(SESSION_EXPIRED));
        return issue(account);
    }

    /** Ends every session of a staff account (password change, deactivation). */
    @Transactional
    public void revokeAllForStaff(UUID staffId) {
        refreshTokens.revokeAllForStaff(staffId, clock.instant());
    }

    /**
     * Marks the presented token used. A token that was already used revokes every session of its owner. A token of the
     * other kind (staff vs customer) is refused without being touched.
     */
    private RefreshToken rotate(String rawRefreshToken, boolean staffToken) {
        Instant now = clock.instant();
        RefreshToken token = refreshTokens.findByTokenHash(sha256(rawRefreshToken))
            .filter(t -> staffToken == (t.getStaffId() != null))
            .orElseThrow(() -> BusinessRuleException.unauthorized(SESSION_EXPIRED));
        if (token.getRevokedAt() != null) {
            // likely a stolen, replayed token
            if (token.getUserId() != null) refreshTokens.revokeAllForUser(token.getUserId(), now);
            else refreshTokens.revokeAllForStaff(token.getStaffId(), now);
            throw BusinessRuleException.unauthorized(SESSION_EXPIRED);
        }
        if (now.isAfter(token.getExpiresAt())) throw BusinessRuleException.unauthorized(SESSION_EXPIRED);
        token.setRevokedAt(now);
        return token;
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
