package com.healthapp.util;

import java.nio.charset.StandardCharsets;
import java.util.Locale;

import com.healthapp.exception.BusinessRuleException;

/** Staff passwords: 10–72 bytes (BCrypt's limit), at least one letter and one digit, not the username. */
public final class PasswordPolicy {

    private PasswordPolicy() {}

    public static void check(String password, String username) {
        if (password == null || password.length() < 10) {
            throw BusinessRuleException.unprocessable("The password must be at least 10 characters.");
        }
        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw BusinessRuleException.unprocessable("The password is too long (72 bytes at most).");
        }
        if (!password.chars().anyMatch(Character::isLetter) || !password.chars().anyMatch(Character::isDigit)) {
            throw BusinessRuleException.unprocessable("The password needs at least one letter and one digit.");
        }
        if (username != null && password.toLowerCase(Locale.ROOT).contains(username.toLowerCase(Locale.ROOT))) {
            throw BusinessRuleException.unprocessable("The password must not contain the username.");
        }
    }

    /** Usernames are case-insensitive: stored lower-case. */
    public static String normalizeUsername(String username) {
        return username == null ? "" : username.trim().toLowerCase(Locale.ROOT);
    }

    /** Same rule as the database check (V13): 3–100 of a–z 0–9 . _ - @ +, so an email address works. */
    public static void checkUsername(String normalized) {
        if (normalized == null || !normalized.matches("[a-z0-9._@+-]{3,100}")) {
            throw BusinessRuleException.unprocessable(
                    "The username must be 3–100 letters, digits or . _ - @ + (an email address works).");
        }
    }
}
