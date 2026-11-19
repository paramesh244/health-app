package com.healthapp.dev;

import java.time.Clock;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

/** DEV ONLY (DEV_SIMULATE_LAB=true): runs {@link DevLabSimulator} every couple of seconds. */
@Slf4j
@Configuration
@EnableScheduling
@ConditionalOnProperty(name = "app.dev.simulate-lab", havingValue = "true")
@RequiredArgsConstructor
public class DevLabJob {

    private final DevLabSimulator simulator;
    private final Clock clock;

    @Scheduled(fixedDelay = 2000, initialDelay = 6000)
    void run() {
        int moved = simulator.advanceDue(clock.instant());
        if (moved > 0) log.info("Dev lab simulator: moved {} booking(s) forward", moved);
    }
}
