package com.healthapp.controller;

import java.util.UUID;

import com.healthapp.dto.PageDto;
import com.healthapp.dto.StaffBookingDtos.CustomerDetail;
import com.healthapp.dto.StaffBookingDtos.CustomerRow;
import com.healthapp.dto.StaffBookingDtos.Stats;
import com.healthapp.service.AdminCustomerService;
import com.healthapp.service.AdminStatsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** ADMIN: dashboard numbers and customer lookup. */
@Tag(name = "Admin · Dashboard & customers")
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminCustomerController {

    private final AdminCustomerService customers;
    private final AdminStatsService stats;

    @Operation(summary = "Today, the last `days` days, active bookings by status, top tests, bookings per day")
    @GetMapping("/stats")
    public Stats stats(@RequestParam(defaultValue = "7") @Min(1) @Max(90) int days) {
        return stats.stats(days);
    }

    @Operation(summary = "Customers, newest first; q: phone, name or email")
    @GetMapping("/customers")
    public PageDto<CustomerRow> customers(@RequestParam(required = false) String q, @RequestParam(defaultValue = "0") @Min(0) int page,
                                          @RequestParam(defaultValue = "25") @Min(1) @Max(100) int size) {
        return customers.search(q, page, size);
    }

    @Operation(summary = "A customer with their family members, addresses and bookings")
    @GetMapping("/customers/{id}")
    public CustomerDetail customer(@PathVariable UUID id) {
        return customers.get(id);
    }
}
