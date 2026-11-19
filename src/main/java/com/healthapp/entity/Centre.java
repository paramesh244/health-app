package com.healthapp.entity;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** A walk-in collection centre. */
@Entity
@Table(name = "centre")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Centre {

    @Id
    private String id;
    private String citySlug;
    private String name;
    private String address;
    private String area;
    private String timings;
    private String phone;
    private BigDecimal distanceKm;
    private BigDecimal rating;

    @JdbcTypeCode(SqlTypes.ARRAY)
    private List<String> facilities = new ArrayList<>();

    private int sortOrder;
    private boolean active;

    public Centre(String id) {
        this.id = id;
    }
}
