package com.healthapp.entity;

import java.math.BigDecimal;
import java.util.UUID;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** A phlebotomist who collects samples at home. */
@Entity
@Table(name = "emedic")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Emedic {

    @Id
    private UUID id;
    private String name;
    private String phone;
    private BigDecimal rating;
    private int collections;
    private String citySlug;
    private boolean active;

    public static Emedic create(String name, String phone, String citySlug) {
        Emedic e = new Emedic();
        e.id = UUID.randomUUID();
        e.name = name;
        e.phone = phone;
        e.citySlug = citySlug;
        e.rating = new BigDecimal("5.0");
        e.active = true;
        return e;
    }
}
