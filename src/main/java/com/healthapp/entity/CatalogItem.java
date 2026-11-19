package com.healthapp.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import com.healthapp.dto.ParameterGroup;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;

/** A bookable lab test ({@code kind = "test"}) or health package ({@code kind = "package"}). */
@Entity
@Table(name = "catalog_item")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class CatalogItem {

    public static final String KIND_TEST = "test";
    public static final String KIND_PACKAGE = "package";

    @Id
    private String id;

    private String kind;
    private String slug;
    private String name;
    private String description;
    private BigDecimal mrp;
    private BigDecimal price;
    private int parameterCount;
    private int tatHours;
    private int fastingHours;

    @JdbcTypeCode(SqlTypes.ARRAY)
    private List<String> samples = new ArrayList<>();

    @JdbcTypeCode(SqlTypes.ARRAY)
    private List<String> systems = new ArrayList<>();

    @JdbcTypeCode(SqlTypes.ARRAY)
    private List<String> conditions = new ArrayList<>();

    @JdbcTypeCode(SqlTypes.ARRAY)
    private List<String> audience = new ArrayList<>();

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "parameter_groups")
    private List<ParameterGroup> groups = new ArrayList<>();

    @JdbcTypeCode(SqlTypes.ARRAY)
    private List<String> whoShouldTake = new ArrayList<>();

    @JdbcTypeCode(SqlTypes.ARRAY)
    private List<String> preparation = new ArrayList<>();

    private boolean popular;
    private boolean seasonal;
    private boolean featured;
    private String badge;
    private BigDecimal rating;
    private int bookingsCount;
    private int sortOrder;
    private boolean active;

    @CreationTimestamp
    @Column(updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;

    /** A new item; id is "t-{slug}" for tests and "p-{slug}" for packages (the seed's convention). */
    public CatalogItem(String id) {
        this.id = id;
    }
}
