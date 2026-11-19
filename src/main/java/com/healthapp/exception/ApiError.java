package com.healthapp.exception;

import java.time.Instant;
import java.util.Map;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * Uniform error body returned by every endpoint. {@code code} is an optional machine-readable reason
 * (e.g. SLOT_FULL, PRICE_CHANGED) so clients can react, not just display the message.
 */
@JsonInclude(JsonInclude.Include.NON_EMPTY)
public record ApiError(
    Instant timestamp,
    int status,
    String error,
    String code,
    String message,
    String path,
    Map<String, String> fieldErrors) {

    public static ApiError of(int status, String error, String message, String path) {
        return of(status, error, null, message, path);
    }

    public static ApiError of(int status, String error, String code, String message, String path) {
        return new ApiError(Instant.now(), status, error, code, message, path, Map.of());
    }
}
