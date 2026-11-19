package com.healthapp.repository;

import java.util.List;

import com.healthapp.entity.Coupon;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CouponRepository extends JpaRepository<Coupon, String> {
    List<Coupon> findByActiveTrueOrderBySortOrder();

    List<Coupon> findAllByOrderBySortOrder();
}
