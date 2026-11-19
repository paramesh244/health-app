package com.healthapp.service;

/** Delivers login codes. Replace {@link LoggingSmsSender} with a real provider (MSG91/Twilio) in Phase 8. */
public interface SmsSender {

    void sendOtp(String phone, String code);
}
