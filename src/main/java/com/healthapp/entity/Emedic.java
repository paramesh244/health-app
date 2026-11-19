package com.healthapp.entity;

import java.math.BigDecimal;
import java.util.UUID;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** A phlebotomist who collects samples at home. */
@Entity
@Table(name = "emedic")
@Getter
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
}
