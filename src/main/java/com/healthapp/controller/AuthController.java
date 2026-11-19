package com.healthapp.controller;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.healthapp.dto.UserDto;
import com.healthapp.service.LoginService;
import com.healthapp.service.OtpService;
import com.healthapp.service.TokenService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Auth", description = "Phone + one-time code login, token refresh and logout")
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private static final String PHONE = "[6-9]\\d{9}";
    private static final String PHONE_MESSAGE = "Enter a valid 10-digit mobile number";

    public record OtpRequest(@NotBlank(message = PHONE_MESSAGE) @Pattern(regexp = PHONE, message = PHONE_MESSAGE) String phone) {}

    /** {@code devCode} is only present on development servers (OTP_DEV_CODE set). */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record OtpSent(boolean sent, String devCode) {}

    public record VerifyRequest(
        @NotBlank(message = PHONE_MESSAGE) @Pattern(regexp = PHONE, message = PHONE_MESSAGE) String phone,
        @NotBlank(message = "Enter the 6-digit code") @Pattern(regexp = "\\d{6}", message = "Enter the 6-digit code") String code) {}

    public record RefreshRequest(@NotBlank String refreshToken) {}

    public record Session(String accessToken, String refreshToken, long expiresIn, UserDto user) {
        static Session from(TokenService.Tokens t) {
            return new Session(t.accessToken(), t.refreshToken(), t.expiresIn(), UserDto.from(t.user()));
        }
    }

    private final OtpService otp;
    private final LoginService login;
    private final TokenService tokens;

    @Operation(summary = "Send a login code to a mobile number")
    @PostMapping("/otp")
    public OtpSent requestOtp(@Valid @RequestBody OtpRequest req) {
        return new OtpSent(true, otp.send(req.phone()));
    }

    @Operation(summary = "Verify the code; creates the account on first login")
    @PostMapping("/verify")
    public Session verify(@Valid @RequestBody VerifyRequest req) {
        return Session.from(login.verify(req.phone(), req.code()));
    }

    @Operation(summary = "Exchange a refresh token for a new access + refresh token")
    @PostMapping("/refresh")
    public Session refresh(@Valid @RequestBody RefreshRequest req) {
        return Session.from(tokens.refresh(req.refreshToken()));
    }

    @Operation(summary = "Revoke a refresh token")
    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(@Valid @RequestBody RefreshRequest req) {
        tokens.revoke(req.refreshToken());
    }
}
