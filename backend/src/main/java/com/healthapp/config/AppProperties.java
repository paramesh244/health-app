package com.healthapp.config;

import java.util.List;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Typed binding for the {@code app.*} block in application.yml. */
@ConfigurationProperties(prefix = "app")
public record AppProperties(Cors cors, Jwt jwt) {

    public record Cors(List<String> allowedOrigins) {}

    public record Jwt(String secret) {}
}
