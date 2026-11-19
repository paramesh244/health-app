package com.healthapp.exception;

import org.springframework.http.HttpStatus;

/**
 * A request that is well-formed but not allowed right now (wrong code, too many attempts, duplicate "Self"…).
 * The message is shown to the user, so keep it friendly.
 */
public class BusinessRuleException extends RuntimeException {

    private final HttpStatus status;
    private final String code;

    public BusinessRuleException(HttpStatus status, String message) {
        this(status, null, message);
    }

    /** {@code code} is a stable, machine-readable reason (e.g. SLOT_FULL) returned in ApiError.code. */
    public BusinessRuleException(HttpStatus status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getCode() {
        return code;
    }

    public static BusinessRuleException conflict(String code, String message) {
        return new BusinessRuleException(HttpStatus.CONFLICT, code, message);
    }

    public static BusinessRuleException badRequest(String message) {
        return new BusinessRuleException(HttpStatus.BAD_REQUEST, message);
    }

    public static BusinessRuleException unauthorized(String message) {
        return new BusinessRuleException(HttpStatus.UNAUTHORIZED, message);
    }

    public static BusinessRuleException conflict(String message) {
        return new BusinessRuleException(HttpStatus.CONFLICT, message);
    }

    public static BusinessRuleException unprocessable(String message) {
        return new BusinessRuleException(HttpStatus.UNPROCESSABLE_CONTENT, message);
    }

    public static BusinessRuleException tooManyRequests(String message) {
        return new BusinessRuleException(HttpStatus.TOO_MANY_REQUESTS, message);
    }
}
