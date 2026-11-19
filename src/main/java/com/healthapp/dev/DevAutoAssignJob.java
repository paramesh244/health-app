package com.healthapp.dev;

import java.time.Clock;

import com.healthapp.service.BookingWorkflow;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

/** DEV ONLY (DEV_AUTO_ASSIGN=true): plays the ops team by assigning new bookings after a few seconds. */
@Slf4j
@Configuration
@EnableScheduling
@ConditionalOnProperty(name = "app.dev.auto-assign", havingValue = "true")
@RequiredArgsConstructor
public class DevAutoAssignJob {

    private final BookingWorkflow workflow;
    private final Clock clock;

    @Scheduled(fixedDelay = 2000, initialDelay = 5000)
    void run() {
        int assigned = workflow.autoAssignDue(clock.instant());
        if (assigned > 0) log.info("Dev auto-assign: assigned {} booking(s)", assigned);
    }
}
