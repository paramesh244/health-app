package com.healthapp.dto;

import java.math.BigDecimal;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.healthapp.dto.AccountDtos.AddressDto;
import com.healthapp.dto.AccountDtos.PatientDto;
import com.healthapp.dto.BookingDtos.BookingDto;
import com.healthapp.dto.ReportDtos.AdminReportDto;
import com.healthapp.dto.StaffDtos.StaffDto;
import com.healthapp.entity.AppUser;
import com.healthapp.entity.Booking;
import com.healthapp.entity.Emedic;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Bookings, eMedics, customers and the dashboard as the admin team and eMedics see them. */
public final class StaffBookingDtos {

    private StaffBookingDtos() {}

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record CustomerRef(String id, String name, String phone, String email) {
        public static CustomerRef from(AppUser u) {
            return new CustomerRef(u.getId().toString(), u.getName(), u.getPhone(), u.getEmail());
        }
    }

    /** A booking (customer shape), who booked it, and every report on it (drafts included). */
    public record StaffBookingView(BookingDto booking, CustomerRef customer, List<AdminReportDto> reports) {}

    /** One row of the admin booking list. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record BookingRow(String code, String status, String mode, String city, String slotDate, String slotStart, String slotEnd,
                             CustomerRef customer, int people, int tests, BigDecimal total, boolean paid, String paymentMethod,
                             String emedic, String createdAt) {
        public static BookingRow from(Booking b, AppUser u) {
            return new BookingRow(b.getCode(), b.getStatus(), b.getMode(), b.getCitySlug(), b.getSlotDate().toString(),
                b.getSlotStart().toString(), b.getSlotEnd().toString(), CustomerRef.from(u), b.getPatients().size(), b.getLines().size(),
                b.getTotal(), b.isPaid(), b.getPaymentMethod(), b.getEmedic() == null ? null : b.getEmedic().getName(),
                b.getCreatedAt().toString());
        }
    }

    /** {@code emedicId}: required for home visits; leave out for lab visits (the centre is notified). */
    public record AssignRequest(String emedicId) {}

    public record AdminCancelRequest(@NotBlank(message = "Give a reason (shown to the customer)") @Size(max = 200) String reason) {}

    // ---- eMedics ----

    public static final String PHONE = "\\+?[0-9 ]{10,16}";

    /** A new eMedic with their login. The password is temporary: they change it at first login. */
    public record CreateEmedicRequest(
        @NotBlank @Size(max = 100) String name,
        @NotBlank @Pattern(regexp = PHONE, message = "Enter a valid phone number") String phone,
        String city,
        @NotBlank @Pattern(regexp = StaffDtos.USERNAME, message = StaffDtos.USERNAME_MESSAGE) String username,
        @NotBlank String password) {}

    /** A login for an existing eMedic who has none yet (e.g. the seeded ones). Temporary password. */
    public record CreateEmedicLoginRequest(
        @NotBlank @Pattern(regexp = StaffDtos.USERNAME, message = StaffDtos.USERNAME_MESSAGE) String username,
        @NotBlank String password) {}

    /** {@code active=false} also disables their login and ends their sessions. */
    public record UpdateEmedicRequest(
        @NotBlank @Size(max = 100) String name,
        @NotBlank @Pattern(regexp = PHONE, message = "Enter a valid phone number") String phone,
        String city,
        boolean active) {}

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record AdminEmedicDto(String id, String name, String phone, String city, BigDecimal rating, int collections, boolean active,
                                 StaffDto account, long bookingsToday) {
        public static AdminEmedicDto from(Emedic e, StaffDto account, long today) {
            return new AdminEmedicDto(e.getId().toString(), e.getName(), e.getPhone(), e.getCitySlug(), e.getRating(),
                e.getCollections(), e.isActive(), account, today);
        }
    }

    // ---- customers ----

    public record CustomerRow(CustomerRef customer, String createdAt) {}

    public record CustomerDetail(CustomerRef customer, String createdAt, List<PatientDto> patients, List<AddressDto> addresses,
                                 List<BookingDto> bookings) {}

    // ---- dashboard ----

    public record Stats(String today, int days, Today todayStats, Window window, List<StatusCount> active, List<TopItem> topItems,
                        List<Day> byDay) {}

    /** Bookings placed today, collections scheduled today, bookings waiting for an eMedic, samples waiting for reports. */
    public record Today(long booked, long collections, long unassigned, long awaitingReports) {}

    /** Over the last {@code days} days (by booking date): bookings, revenue (not cancelled), paid revenue, cancellations. */
    public record Window(long bookings, BigDecimal revenue, BigDecimal paidRevenue, long cancelled) {}

    public record StatusCount(String status, long count) {}

    public record TopItem(String itemId, String name, long booked, BigDecimal revenue) {}

    public record Day(String date, long bookings, BigDecimal revenue) {}
}
