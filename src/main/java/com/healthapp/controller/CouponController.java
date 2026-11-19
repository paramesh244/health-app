package com.healthapp.controller;

import java.util.List;

import com.healthapp.service.CouponService.CouponDto;
import com.healthapp.service.CouponService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Coupons", description = "Publicly listed discount codes")
@RestController
@RequestMapping("/api/coupons")
@RequiredArgsConstructor
public class CouponController {

    private final CouponService coupons;

    @Operation(summary = "Coupons currently available to customers")
    @GetMapping
    public List<CouponDto> available() {
        return coupons.available();
    }
}
