package com.healthapp.config;

import java.io.IOException;

import com.healthapp.entity.AppUser;
import com.healthapp.entity.StaffAccount;
import com.healthapp.exception.ApiError;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.AccessDeniedHandler;
import tools.jackson.databind.json.JsonMapper;

/**
 * Stateless JWT security:
 *   public       – health/info, Swagger, /api/auth/** and /api/staff/auth/** (logins), read-only catalog, locations,
 *                  coupons and slots, POST /api/quote
 *   any staff    – /api/staff/me/** (own account, password change)
 *   SUPER_ADMIN  – catalog, cities, centres, admin accounts and the audit log under /api/admin/**
 *   ADMIN+       – the rest of /api/admin/**
 *   EMEDIC       – /api/emedic/** (their own bookings)
 *   customers    – everything else under /api/** (e.g. /api/me/**)
 *   public  – GET on anything outside /api (the bundled Angular app; see SpaWebConfig)
 * Errors are returned in the same ApiError JSON shape as the rest of the API.
 */
@Configuration
public class SecurityConfig {

    private static final String SUPER_ADMIN = StaffAccount.SUPER_ADMIN, ADMIN = StaffAccount.ADMIN, EMEDIC = StaffAccount.EMEDIC;

    /** The catalog (tests/packages, cities, centres), admin accounts and the audit log. */
    static final String[] SUPER_ADMIN_ONLY = {
        "/api/admin/catalog/**", "/api/admin/cities/**", "/api/admin/centres/**", "/api/admin/admins/**", "/api/admin/audit/**"};

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, JwtAuthenticationConverter jwtConverter, JsonMapper json) throws Exception {
        AuthenticationEntryPoint unauthorized = (req, res, ex) ->
            write(json, req, res, HttpStatus.UNAUTHORIZED, "Please log in to continue.");
        AccessDeniedHandler forbidden = (req, res, ex) ->
            write(json, req, res, HttpStatus.FORBIDDEN, "You don't have access to this.");

        http
            .csrf(AbstractHttpConfigurer::disable)
            .cors(Customizer.withDefaults())
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .httpBasic(AbstractHttpConfigurer::disable)
            .formLogin(AbstractHttpConfigurer::disable)
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/actuator/health/**", "/actuator/info").permitAll()
                .requestMatchers("/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs/**").permitAll()
                .requestMatchers("/api/auth/**", "/api/staff/auth/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/catalog/**", "/api/cities", "/api/centres", "/api/serviceability", "/api/coupons", "/api/slots").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/quote").permitAll()
                .requestMatchers("/api/staff/me/**").hasAnyRole(SUPER_ADMIN, ADMIN, EMEDIC, JwtConfig.PASSWORD_CHANGE_ROLE)
                .requestMatchers(SUPER_ADMIN_ONLY).hasRole(SUPER_ADMIN)
                .requestMatchers("/api/admin/**").hasAnyRole(SUPER_ADMIN, ADMIN)
                .requestMatchers("/api/emedic/**").hasRole(EMEDIC)
                .requestMatchers("/api/**").hasRole(AppUser.ROLE_USER)
                // Everything outside /api is the bundled Angular app (static files + SPA routes): public, read-only.
                .requestMatchers(HttpMethod.GET, "/**").permitAll()
                .anyRequest().denyAll())
            .oauth2ResourceServer(o -> o
                .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtConverter))
                .authenticationEntryPoint(unauthorized)
                .accessDeniedHandler(forbidden))
            .exceptionHandling(e -> e.authenticationEntryPoint(unauthorized).accessDeniedHandler(forbidden));
        return http.build();
    }

    /** Hashes one-time login codes and staff passwords. */
    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    private static void write(JsonMapper json, HttpServletRequest req, HttpServletResponse res, HttpStatus status, String message)
        throws IOException {
        res.setStatus(status.value());
        res.setContentType(MediaType.APPLICATION_JSON_VALUE);
        json.writeValue(res.getOutputStream(), ApiError.of(status.value(), status.getReasonPhrase(), message, req.getRequestURI()));
    }
}
