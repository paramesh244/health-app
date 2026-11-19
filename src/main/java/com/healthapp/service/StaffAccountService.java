package com.healthapp.service;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.healthapp.config.AppProperties;
import com.healthapp.dto.StaffDtos.StaffDto;
import com.healthapp.dto.StaffDtos.StaffSession;
import com.healthapp.entity.StaffAccount;
import com.healthapp.exception.BusinessRuleException;
import com.healthapp.exception.NotFoundException;
import com.healthapp.repository.StaffAccountRepository;
import com.healthapp.util.CurrentStaff;
import com.healthapp.util.PasswordPolicy;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Staff logins (username + password) and the accounts themselves. Wrong passwords count towards a temporary lock;
 * the error never says whether the username exists. Passwords chosen by someone else must be changed at first login.
 */
@Service
public class StaffAccountService {

    private static final String BAD_LOGIN = "Incorrect username or password.";

    private final StaffAccountRepository accounts;
    private final PasswordEncoder encoder;
    private final TokenService tokens;
    private final AuditService audit;
    private final AppProperties.Staff rules;
    private final Clock clock;
    /** Compared against when the username doesn't exist, so both cases take the same time. */
    private final String dummyHash;

    StaffAccountService(StaffAccountRepository accounts, PasswordEncoder encoder, TokenService tokens, AuditService audit,
                        AppProperties props, Clock clock) {
        this.accounts = accounts;
        this.encoder = encoder;
        this.tokens = tokens;
        this.audit = audit;
        this.rules = props.staff();
        this.clock = clock;
        this.dummyHash = encoder.encode("not-a-real-password-0");
    }

    // ---- login ----

    @Transactional(noRollbackFor = BusinessRuleException.class)
    public StaffSession login(String username, String password) {
        Instant now = clock.instant();
        StaffAccount a = accounts.findByUsername(PasswordPolicy.normalizeUsername(username)).orElse(null);
        if (a == null) {
            encoder.matches(password, dummyHash);
            throw BusinessRuleException.unauthorized(BAD_LOGIN);
        }
        if (a.getLockedUntil() != null && now.isBefore(a.getLockedUntil())) {
            throw new BusinessRuleException(HttpStatus.TOO_MANY_REQUESTS, "ACCOUNT_LOCKED",
                "Too many wrong passwords. Try again in " + minutesUntil(a.getLockedUntil(), now) + ".");
        }
        if (!encoder.matches(password, a.getPasswordHash())) {
            a.setFailedLogins(a.getFailedLogins() + 1);
            if (a.getFailedLogins() >= rules.maxFailedLogins()) {
                a.setFailedLogins(0);
                a.setLockedUntil(now.plus(rules.lockout()));
            }
            throw BusinessRuleException.unauthorized(BAD_LOGIN);
        }
        if (!a.isActive()) throw new BusinessRuleException(HttpStatus.FORBIDDEN, "ACCOUNT_DISABLED", "This account has been disabled.");
        a.setFailedLogins(0);
        a.setLockedUntil(null);
        a.setLastLoginAt(now);
        return session(tokens.issue(a));
    }

    @Transactional(noRollbackFor = BusinessRuleException.class)
    public StaffSession refresh(String refreshToken) {
        return session(tokens.refreshStaff(refreshToken));
    }

    @Transactional(readOnly = true)
    public StaffDto me(UUID id) {
        return StaffDto.from(load(id));
    }

    /** Ends all other sessions and returns a fresh one (the pending password change is cleared). */
    @Transactional
    public StaffSession changePassword(UUID id, String current, String next) {
        StaffAccount a = load(id);
        if (!encoder.matches(current, a.getPasswordHash())) {
            throw BusinessRuleException.unprocessable("Your current password is wrong.");
        }
        if (encoder.matches(next, a.getPasswordHash())) {
            throw BusinessRuleException.unprocessable("Choose a password different from the current one.");
        }
        PasswordPolicy.check(next, a.getUsername());
        setPassword(a, next, false);
        tokens.revokeAllForStaff(a.getId());
        return session(tokens.issue(a));
    }

    // ---- accounts (used by the admin APIs) ----

    @Transactional(readOnly = true)
    public List<StaffDto> list(List<String> roles) {
        return accounts.findByRoleInOrderByName(roles).stream().map(StaffDto::from).toList();
    }

    /** A new account with a temporary password (or a final one for the startup bootstrap). */
    @Transactional
    public StaffAccount create(String username, String name, String role, UUID emedicId, String password, boolean temporary) {
        String u = PasswordPolicy.normalizeUsername(username);
        PasswordPolicy.checkUsername(u);
        if (accounts.existsByUsername(u)) throw BusinessRuleException.conflict("USERNAME_TAKEN", "The username " + u + " is taken.");
        PasswordPolicy.check(password, u);
        return accounts.save(StaffAccount.create(u, encoder.encode(password), name.trim(), role, emedicId, temporary, clock.instant()));
    }

    @Transactional
    public StaffDto createAdmin(CurrentStaff actor, String username, String name, String role, String password) {
        StaffAccount a = create(username, name, role, null, password, true);
        StaffDto dto = StaffDto.from(a);
        audit.record(actor, "admin.create", "staff_account", a.getId().toString(), null, dto);
        return dto;
    }

    @Transactional
    public StaffDto updateAdmin(CurrentStaff actor, UUID id, String name, String role, boolean active) {
        StaffAccount a = load(id);
        if (!a.isAdmin()) throw new NotFoundException("Admin not found: " + id);
        StaffDto before = StaffDto.from(a);
        boolean demoteOrDisable = StaffAccount.SUPER_ADMIN.equals(a.getRole()) && (!StaffAccount.SUPER_ADMIN.equals(role) || !active);
        if (a.getId().equals(actor.id()) && (demoteOrDisable || !active)) {
            throw BusinessRuleException.unprocessable("You can't disable or demote your own account.");
        }
        if (demoteOrDisable && a.isActive() && accounts.countByRoleAndActiveTrue(StaffAccount.SUPER_ADMIN) <= 1) {
            throw BusinessRuleException.unprocessable("There must always be at least one active super admin.");
        }
        a.setName(name.trim());
        a.setRole(role);
        setActive(a, active);
        StaffDto after = StaffDto.from(a);
        audit.record(actor, "admin.update", "staff_account", a.getId().toString(), before, after);
        return after;
    }

    /** Temporary password for an admin (super admin only) or an eMedic (any admin). */
    @Transactional
    public StaffDto resetPassword(CurrentStaff actor, StaffAccount a, String password) {
        PasswordPolicy.check(password, a.getUsername());
        setPassword(a, password, true);
        tokens.revokeAllForStaff(a.getId());
        audit.record(actor, "staff.reset_password", "staff_account", a.getId().toString(), null, null);
        return StaffDto.from(a);
    }

    @Transactional
    public StaffDto resetAdminPassword(CurrentStaff actor, UUID id, String password) {
        StaffAccount a = load(id);
        if (!a.isAdmin()) throw new NotFoundException("Admin not found: " + id);
        return resetPassword(actor, a, password);
    }

    /** Disabling an account also ends its sessions (an access token still works until it expires, ≤ 15 min). */
    public void setActive(StaffAccount a, boolean active) {
        if (a.isActive() && !active) tokens.revokeAllForStaff(a.getId());
        a.setActive(active);
        a.setUpdatedAt(clock.instant());
    }

    public StaffAccount load(UUID id) {
        return accounts.findById(id).orElseThrow(() -> new NotFoundException("Staff account not found: " + id));
    }

    private void setPassword(StaffAccount a, String password, boolean temporary) {
        Instant now = clock.instant();
        a.setPasswordHash(encoder.encode(password));
        a.setMustChangePassword(temporary);
        a.setPasswordChangedAt(now);
        a.setFailedLogins(0);
        a.setLockedUntil(null);
        a.setUpdatedAt(now);
    }

    private static StaffSession session(TokenService.StaffTokens t) {
        return new StaffSession(t.accessToken(), t.refreshToken(), t.expiresIn(), StaffDto.from(t.staff()));
    }

    private static String minutesUntil(Instant until, Instant now) {
        long minutes = Math.max(1, (until.getEpochSecond() - now.getEpochSecond() + 59) / 60);
        return minutes == 1 ? "a minute" : minutes + " minutes";
    }
}
