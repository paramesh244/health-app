package com.healthapp.common;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class InrTest {

    @ParameterizedTest
    @CsvSource({
        "0, 0", "99, 99", "999.00, 999", "1000, '1,000'", "1999, '1,999'", "99999, '99,999'",
        "100000, '1,00,000'", "12345678, '1,23,45,678'", "499.50, 499.5", "1234.5678, '1,234.568'"})
    void formatsLikeJavaScriptEnIn(String amount, String expected) {
        assertThat(Inr.format(new BigDecimal(amount))).isEqualTo(expected);
    }
}
