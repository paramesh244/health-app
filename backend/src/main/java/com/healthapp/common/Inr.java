package com.healthapp.common;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Formats rupee amounts like JavaScript's {@code n.toLocaleString('en-IN')}: Indian digit grouping
 * (1,00,000), up to 3 decimals, no trailing zeros. Keeps server messages identical to the frontend's.
 */
public final class Inr {

    private Inr() {}

    public static String format(BigDecimal amount) {
        BigDecimal v = amount.setScale(3, RoundingMode.HALF_UP).stripTrailingZeros();
        boolean negative = v.signum() < 0;
        String plain = v.abs().toPlainString();
        int dot = plain.indexOf('.');
        String whole = dot < 0 ? plain : plain.substring(0, dot);
        String fraction = dot < 0 ? "" : plain.substring(dot);

        StringBuilder grouped = new StringBuilder();
        int len = whole.length();
        if (len <= 3) {
            grouped.append(whole);
        } else {
            String head = whole.substring(0, len - 3);
            for (int i = 0; i < head.length(); i++) {
                if (i > 0 && (head.length() - i) % 2 == 0) grouped.append(',');
                grouped.append(head.charAt(i));
            }
            grouped.append(',').append(whole.substring(len - 3));
        }
        return (negative ? "-" : "") + grouped + fraction;
    }
}
