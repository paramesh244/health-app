package com.healthapp.service;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;

import com.healthapp.config.AppProperties;
import com.healthapp.entity.OtpChallenge;
import com.healthapp.exception.BusinessRuleException;
import com.healthapp.repository.OtpChallengeRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Issues and checks one-time login codes, with resend cooldown, hourly cap and attempt limits. */
@Service
public class OtpService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final OtpChallengeRepository challenges;
    private final SmsSender sms;
    private final PasswordEncoder encoder;
    private final AppProperties.Otp rules;
    private final Clock clock;

    OtpService(OtpChallengeRepository challenges, SmsSender sms, PasswordEncoder encoder, AppProperties props, Clock clock) {
        this.challenges = challenges;
        this.sms = sms;
        this.encoder = encoder;
        this.rules = props.otp();
        this.clock = clock;
    }

    /** Sends a new code. Returns the code only when a dev code is configured, otherwise null. */
    @Transactional
    public String send(String phone) {
        Instant now = clock.instant();
        challenges.findTopByPhoneOrderByCreatedAtDesc(phone).ifPresent(last -> {
            long wait = rules.resendCooldown().minus(Duration.between(last.getCreatedAt(), now)).toSeconds();
            if (wait > 0) throw BusinessRuleException.tooManyRequests("Please wait " + wait + " seconds before requesting another code.");
        });
        if (challenges.countByPhoneAndCreatedAtAfter(phone, now.minus(Duration.ofHours(1))) >= rules.maxPerHour()) {
            throw BusinessRuleException.tooManyRequests("Too many codes requested. Please try again in an hour.");
        }
        String code = rules.hasDevCode() ? rules.devCode() : String.format("%06d", RANDOM.nextInt(1_000_000));
        challenges.save(new OtpChallenge(phone, encoder.encode(code), now.plus(rules.ttl()), now));
        sms.sendOtp(phone, code);
        return rules.hasDevCode() ? code : null;
    }

    /** Checks the code against the newest challenge. Failed attempts are committed even though we throw. */
    @Transactional(noRollbackFor = BusinessRuleException.class)
    public void verify(String phone, String code) {
        Instant now = clock.instant();
        OtpChallenge c = challenges.findTopByPhoneOrderByCreatedAtDesc(phone)
            .filter(x -> x.getConsumedAt() == null)
            .orElseThrow(() -> BusinessRuleException.badRequest("Request a login code first."));
        if (now.isAfter(c.getExpiresAt())) {
            throw BusinessRuleException.badRequest("This code has expired. Request a new one.");
        }
        if (c.getAttempts() >= rules.maxAttempts()) {
            throw BusinessRuleException.tooManyRequests("Too many incorrect attempts. Request a new code.");
        }
        c.setAttempts(c.getAttempts() + 1);
        if (!encoder.matches(code, c.getCodeHash())) {
            int left = rules.maxAttempts() - c.getAttempts();
            throw left > 0
                ? BusinessRuleException.badRequest("Incorrect code. " + left + (left == 1 ? " attempt" : " attempts") + " left.")
                : BusinessRuleException.tooManyRequests("Too many incorrect attempts. Request a new code.");
        }
        c.setConsumedAt(now);
    }
}
