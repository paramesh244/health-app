package com.healthapp.entity;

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

@Entity
@Table(name = "city")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class City {

    @Id
    private String slug;
    private String name;

    @JdbcTypeCode(SqlTypes.ARRAY)
    private List<String> areas = new ArrayList<>();

    /** A pincode is served by this city when it starts with one of these prefixes. */
    @JdbcTypeCode(SqlTypes.ARRAY)
    private List<String> pincodePrefixes = new ArrayList<>();

    private int sortOrder;
    private boolean active;

    public City(String slug) {
        this.slug = slug;
    }
}
