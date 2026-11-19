package com.healthapp.entity;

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
@Table(name = "booking_patient")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class BookingPatient {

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

    public BookingPatient(Booking booking, UUID patientId, String name, int age, String gender, String relation, int position) {
        this.booking = booking;
        this.patientId = patientId;
        this.name = name;
        this.age = age;
        this.gender = gender;
        this.relation = relation;
        this.position = position;
    }
}
