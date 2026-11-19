package com.healthapp.auth;

import java.time.Clock;

import com.healthapp.common.BusinessRuleException;
import com.healthapp.config.AppProperties;
import com.healthapp.user.AppUser;
import com.healthapp.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
class LoginService {

    private final OtpService otp;
    private final TokenService tokens;
    private final UserRepository users;
    private final Clock clock;
    private final AppProperties props;

    /** Verifies the code, creating the account on first login, and starts a session. Phones in ADMIN_PHONES become ADMIN. */
    @Transactional(noRollbackFor = BusinessRuleException.class)
    public TokenService.Tokens verify(String phone, String code) {
        otp.verify(phone, code);
        AppUser user = users.findByPhone(phone).orElseGet(() -> users.save(AppUser.newCustomer(phone, clock.instant())));
        if (props.admin().phones().contains(phone) && AppUser.ROLE_USER.equals(user.getRole())) {
            user.setRole("ADMIN");
            user.setUpdatedAt(clock.instant());
            log.info("Made {}…{} an ADMIN (ADMIN_PHONES)", phone.substring(0, 2), phone.substring(phone.length() - 2));
        }
        return tokens.issue(user);
    }
}
