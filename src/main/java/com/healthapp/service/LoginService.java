package com.healthapp.service;

import java.time.Clock;

import com.healthapp.entity.AppUser;
import com.healthapp.exception.BusinessRuleException;
import com.healthapp.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class LoginService {

    private final OtpService otp;
    private final TokenService tokens;
    private final UserRepository users;
    private final Clock clock;

    /** Verifies the code, creating the account on first login, and starts a session. */
    @Transactional(noRollbackFor = BusinessRuleException.class)
    public TokenService.Tokens verify(String phone, String code) {
        otp.verify(phone, code);
        AppUser user = users.findByPhone(phone).orElseGet(() -> users.save(AppUser.newCustomer(phone, clock.instant())));
        return tokens.issue(user);
    }
}
