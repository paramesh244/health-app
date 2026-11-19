package com.healthapp.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/** Development stand-in: writes the code to the application log instead of sending an SMS. */
@Slf4j
@Component
public class LoggingSmsSender implements SmsSender {

    @Override
    public void sendOtp(String phone, String code) {
        log.warn("No SMS provider configured. Login code for ******{}: {}", phone.substring(phone.length() - 4), code);
    }
}
