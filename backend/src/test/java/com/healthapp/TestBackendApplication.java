package com.healthapp;

import org.springframework.boot.SpringApplication;

/** Run the app locally against a Testcontainers Postgres instead of the .env database. */
public class TestBackendApplication {

    public static void main(String[] args) {
        SpringApplication.from(BackendApplication::main).with(TestcontainersConfiguration.class).run(args);
    }
}
