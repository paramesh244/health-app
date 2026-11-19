package com.healthapp.dto;

import java.math.BigDecimal;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.healthapp.dto.AccountDtos.AddressDto;
import com.healthapp.dto.AccountDtos.PatientDto;
import com.healthapp.dto.LocationDtos.CentreDto;
import com.healthapp.dto.SlotDtos.SlotDto;
import com.healthapp.entity.Booking;
import com.healthapp.entity.Emedic;
import com.healthapp.util.SlotPeriods;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** JSON shapes mirroring Booking and friends in frontend/src/app/core/models/booking.model.ts. */
public final class BookingDtos {

    private BookingDtos() {}

    private static final DateTimeFormatter HH_MM = DateTimeFormatter.ofPattern("HH:mm");

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record BookingDto(
        String id,
        String createdAt,
        String status,
        String mode,
        SlotDto slot,
        AddressDto address,
        CentreDto centre,
        List<PatientDto> patients,
        List<LineDto> lines,
        BillDto bill,
        PaymentDto payment,
        List<EventDto> timeline,
        EmedicDto emedic,
        String cancelReason,
        List<String> reportIds) {

        /** {@code reportIds}: codes of the booking's published reports (left out when there are none). */
        public static BookingDto from(Booking b, List<String> reportIds) {
            String slotId = b.getSlotDate() + "_" + b.getSlotKey();
            boolean express = "express".equals(b.getSlotKey());
            SlotDto slot = new SlotDto(slotId, b.getSlotDate().toString(), HH_MM.format(b.getSlotStart()), HH_MM.format(b.getSlotEnd()),
                com.healthapp.util.SlotPeriods.of(b.getSlotStart()), 0, express ? Boolean.TRUE : null);
            Emedic e = b.getEmedic();
            return new BookingDto(
                b.getCode(),
                b.getCreatedAt().toString(),
                b.getStatus(),
                b.getMode(),
                slot,
                b.getAddress(),
                b.getCentre(),
                b.getPatients().stream()
                    .map(p -> new PatientDto(p.getPatientId().toString(), p.getName(), p.getAge(), p.getGender(), p.getRelation()))
                    .toList(),
                b.getLines().stream()
                    .map(l -> new LineDto(l.getItemId(), l.getName(), l.getKind(), l.getPrice(), l.getMrp(),
                        l.getPatientIds().stream().map(UUID::toString).toList(), l.getFastingHours()))
                    .toList(),
                new BillDto(b.getMrp(), b.getPrice(), b.getDiscount(), b.getCoupon(), b.getCouponCode(), b.getCollectionFee(), b.getTotal()),
                new PaymentDto(b.getPaymentMethod(), b.isPaid()),
                b.getEvents().stream().map(ev -> new EventDto(ev.getStatus(), ev.getAt().toString(), ev.getNote())).toList(),
                e == null ? null : new EmedicDto(e.getName(), e.getPhone(), e.getRating(), e.getCollections()),
                b.getCancelReason(),
                reportIds == null || reportIds.isEmpty() ? null : List.copyOf(reportIds));
        }
    }

    public record LineDto(String itemId, String name, String kind, BigDecimal price, BigDecimal mrp, List<String> patientIds,
                          int fastingHours) {}

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record BillDto(BigDecimal mrp, BigDecimal price, BigDecimal discount, BigDecimal coupon, String couponCode,
                          BigDecimal collectionFee, BigDecimal total) {}

    public record PaymentDto(String method, boolean paid) {}

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record EventDto(String status, String at, String note) {}

    public record EmedicDto(String name, String phone, BigDecimal rating, int collections) {}

    // ---- requests ----

    public record LineRequest(
        @NotBlank String itemId,
        @NotEmpty(message = "Assign every test to at least one person") @Size(max = 10) List<@NotNull UUID> patientIds) {}

    /**
     * Prices are never taken from the client. {@code expectedTotal} is what the customer saw; if the server's
     * total differs the booking is refused with PRICE_CHANGED so nobody is charged an amount they didn't see.
     */
    public record CreateBookingRequest(
        @NotNull @Pattern(regexp = "home|lab", message = "must be 'home' or 'lab'") String mode,
        @NotBlank(message = "Pick a time slot") String slotId,
        UUID addressId,
        String centreId,
        @NotEmpty(message = "Add at least one test") @Size(max = 20) List<@Valid @NotNull LineRequest> lines,
        @Size(max = 30) String couponCode,
        @NotNull @Pattern(regexp = "upi|card|cash", message = "must be upi, card or cash") String paymentMethod,
        BigDecimal expectedTotal) {}

    public record RescheduleRequest(@NotBlank(message = "Pick a new slot") String slotId) {}

    public record CancelRequest(@NotBlank(message = "Tell us why you're cancelling") @Size(max = 200) String reason) {}
}
