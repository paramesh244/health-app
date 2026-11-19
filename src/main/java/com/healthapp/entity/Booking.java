package com.healthapp.entity;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import com.healthapp.dto.AccountDtos.AddressDto;
import com.healthapp.dto.LocationDtos.CentreDto;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "booking")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Booking {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    private String code;
    private UUID userId;
    private String status;
    private String mode;
    private String citySlug;
    private LocalDate slotDate;
    private String slotKey;
    private LocalTime slotStart;
    private LocalTime slotEnd;

    @JdbcTypeCode(SqlTypes.JSON)
    private AddressDto address;

    @JdbcTypeCode(SqlTypes.JSON)
    private CentreDto centre;

    private BigDecimal mrp;
    private BigDecimal price;
    private BigDecimal discount;
    private BigDecimal coupon;
    private String couponCode;
    private BigDecimal collectionFee;
    private BigDecimal total;
    private String paymentMethod;
    private boolean paid;
    private String cancelReason;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "emedic_id")
    private Emedic emedic;

    private Instant createdAt;
    private Instant updatedAt;

    @OneToMany(mappedBy = "booking", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position")
    private List<BookingPatient> patients = new ArrayList<>();

    @OneToMany(mappedBy = "booking", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position")
    private List<BookingLine> lines = new ArrayList<>();

    @OneToMany(mappedBy = "booking", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("at")
    private List<BookingEvent> events = new ArrayList<>();

    public Booking(String code, UUID userId, Instant now) {
        this.code = code;
        this.userId = userId;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public void addEvent(String status, String note, String actor, Instant at) {
        events.add(new BookingEvent(this, status, note, actor, at));
        updatedAt = at;
    }
}
