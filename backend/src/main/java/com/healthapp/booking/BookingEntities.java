package com.healthapp.booking;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.healthapp.account.AccountDtos.AddressDto;
import com.healthapp.location.LocationDtos.CentreDto;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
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
import org.springframework.data.jpa.repository.JpaRepository;

/** A phlebotomist who collects samples at home. */
@Entity
@Table(name = "emedic")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class Emedic {

    @Id
    private UUID id;
    private String name;
    private String phone;
    private BigDecimal rating;
    private int collections;
    private String citySlug;
    private boolean active;
}

interface EmedicRepository extends JpaRepository<Emedic, UUID> {
    List<Emedic> findByActiveTrue();
}

@Entity
@Table(name = "booking")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class Booking {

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

    Booking(String code, UUID userId, Instant now) {
        this.code = code;
        this.userId = userId;
        this.createdAt = now;
        this.updatedAt = now;
    }

    void addEvent(String status, String note, String actor, Instant at) {
        events.add(new BookingEvent(this, status, note, actor, at));
        updatedAt = at;
    }
}

interface BookingRepository extends JpaRepository<Booking, UUID> {
    List<Booking> findByUserIdOrderByCreatedAtDesc(UUID userId);

    Optional<Booking> findByCodeAndUserId(String code, UUID userId);

    boolean existsByCode(String code);

    Optional<Booking> findByCode(String code);

    List<Booking> findByStatusAndCreatedAtBefore(String status, Instant before);

    List<Booking> findByStatusInAndUpdatedAtBefore(java.util.Collection<String> statuses, Instant before);
}

@Entity
@Table(name = "booking_patient")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class BookingPatient {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "booking_id")
    private Booking booking;

    private UUID patientId;
    private String name;
    private int age;
    private String gender;
    private String relation;
    private int position;

    BookingPatient(Booking booking, UUID patientId, String name, int age, String gender, String relation, int position) {
        this.booking = booking;
        this.patientId = patientId;
        this.name = name;
        this.age = age;
        this.gender = gender;
        this.relation = relation;
        this.position = position;
    }
}

@Entity
@Table(name = "booking_line")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class BookingLine {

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

    BookingLine(Booking booking, String itemId, String name, String kind, BigDecimal price, BigDecimal mrp, int fastingHours,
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

@Entity
@Table(name = "booking_event")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class BookingEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "booking_id")
    private Booking booking;

    private String status;
    private String note;
    /** customer | system | ops. */
    private String actor;
    private Instant at;

    BookingEvent(Booking booking, String status, String note, String actor, Instant at) {
        this.booking = booking;
        this.status = status;
        this.note = note;
        this.actor = actor;
        this.at = at;
    }
}
