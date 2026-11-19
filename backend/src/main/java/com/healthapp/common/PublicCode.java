package com.healthapp.common;

import java.security.SecureRandom;
import java.util.function.Predicate;

/** Short public ids shown to customers, e.g. BK7Q2M4X or RP4K9T2M: a prefix plus 6 unambiguous characters. */
public final class PublicCode {

    private static final char[] CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789".toCharArray();
    private static final SecureRandom RANDOM = new SecureRandom();

    private PublicCode() {}

    /** A new code with the given 2-letter prefix that {@code taken} says is not in use yet. */
    public static String generate(String prefix, Predicate<String> taken) {
        for (int attempt = 0; attempt < 10; attempt++) {
            StringBuilder sb = new StringBuilder(prefix);
            for (int i = 0; i < 6; i++) sb.append(CHARS[RANDOM.nextInt(CHARS.length)]);
            if (!taken.test(sb.toString())) return sb.toString();
        }
        throw new IllegalStateException("Could not generate a unique " + prefix + " code");
    }
}
