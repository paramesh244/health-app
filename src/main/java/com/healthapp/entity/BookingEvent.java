package com.healthapp.entity;

import java.time.Instant;
import java.util.UUID;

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

@Entity
@Table(name = "booking_event")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class BookingEvent {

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
