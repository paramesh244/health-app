package com.healthapp.entity;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "booking_line")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class BookingLine {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "booking_id")
    private Booking booking;

    private String itemId;
    private String name;
    private String kind;
    private BigDecimal price;
    private BigDecimal mrp;
    private int fastingHours;

    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(name = "patient_ids")
    private List<UUID> patientIds = new ArrayList<>();

    private int position;

    public BookingLine(Booking booking, String itemId, String name, String kind, BigDecimal price, BigDecimal mrp, int fastingHours,
                List<UUID> patientIds, int position) {
        this.booking = booking;
        this.itemId = itemId;
        this.name = name;
        this.kind = kind;
        this.price = price;
        this.mrp = mrp;
        this.fastingHours = fastingHours;
        this.patientIds = new ArrayList<>(patientIds);
        this.position = position;
    }
}
