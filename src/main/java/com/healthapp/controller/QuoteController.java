package com.healthapp.controller;

import com.healthapp.dto.PricingDtos.Bill;
import com.healthapp.dto.PricingDtos.QuoteRequest;
import com.healthapp.service.PricingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Pricing", description = "Authoritative bill for a cart (public)")
@RestController
@RequestMapping("/api/quote")
@RequiredArgsConstructor
public class QuoteController {

    private final PricingService pricing;

    @Operation(summary = "Price a cart: items × patients, coupon and collection fee, using current server prices")
    @PostMapping
    public Bill quote(@Valid @RequestBody QuoteRequest req) {
        return pricing.quote(req);
    }
}
