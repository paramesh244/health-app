package com.healthapp.booking;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import com.healthapp.account.AccountDtos.AddressDto;
import com.healthapp.account.AccountDtos.PatientDto;
import com.healthapp.account.AddressService;
import com.healthapp.account.PatientService;
import com.healthapp.booking.BookingDtos.BookingDto;
import com.healthapp.booking.BookingDtos.CreateBookingRequest;
import com.healthapp.booking.BookingDtos.LineRequest;
import com.healthapp.catalog.CatalogDtos.CatalogItemDto;
import com.healthapp.catalog.CatalogService;
import com.healthapp.common.BusinessRuleException;
import com.healthapp.common.Inr;
import com.healthapp.common.NotFoundException;
import com.healthapp.common.PublicCode;
import com.healthapp.config.AppProperties;
import com.healthapp.location.LocationDtos.CentreDto;
import com.healthapp.location.LocationService;
import com.healthapp.pricing.PricingDtos.Bill;
import com.healthapp.pricing.PricingDtos.PricedLine;
import com.healthapp.pricing.PricingService;
import com.healthapp.report.ReportService;
import com.healthapp.slot.SlotService;
import com.healthapp.slot.SlotService.Reservation;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Customer bookings. Everything the customer sends is re-checked: their own patients and address, a slot that is
 * still offered (reserved atomically), current catalog prices, and the coupon. Status changes after booking go
 * through {@link BookingWorkflow}.
 */
@Service
public class BookingService {

    static final String BOOKED = "booked";
    static final String ASSIGNED = "assigned";
    static final String CANCELLED = "cancelled";
    static final String CUSTOMER = "customer";
    private static final Set<String> CHANGEABLE = Set.of(BOOKED, ASSIGNED);

    private final BookingRepository bookings;
    private final SlotService slots;
    private final PatientService patients;
    private final AddressService addresses;
    private final LocationService locations;
    private final CatalogService catalog;
    private final PricingService pricing;
    private final ReportService reports;
    private final Duration changeCutoff;
    private final Clock clock;

    BookingService(BookingRepository bookings, SlotService slots, PatientService patients, AddressService addresses,
                   LocationService locations, CatalogService catalog, PricingService pricing, ReportService reports,
                   AppProperties props, Clock clock) {
        this.bookings = bookings;
        this.slots = slots;
        this.patients = patients;
        this.addresses = addresses;
        this.locations = locations;
        this.catalog = catalog;
        this.pricing = pricing;
        this.reports = reports;
        this.changeCutoff = props.bookings().changeCutoff();
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<BookingDto> list(UUID userId) {
        List<Booking> found = bookings.findByUserIdOrderByCreatedAtDesc(userId);
        Map<UUID, List<String>> reportIds = reports.publishedCodes(found.stream().map(Booking::getId).toList());
        return found.stream().map(b -> BookingDto.from(b, reportIds.get(b.getId()))).toList();
    }

    @Transactional(readOnly = true)
    public BookingDto get(UUID userId, String code) {
        return dto(load(userId, code));
    }

    @Transactional
    public BookingDto create(UUID userId, CreateBookingRequest req) {
        // 1. tests, at current catalog prices
        Set<String> seen = new java.util.HashSet<>();
        List<CatalogItemDto> items = new ArrayList<>();
        for (LineRequest line : req.lines()) {
            if (!seen.add(line.itemId())) throw BusinessRuleException.unprocessable("Each test can be added only once.");
            try {
                items.add(catalog.getById(line.itemId()));
            } catch (NotFoundException e) {
                throw BusinessRuleException.unprocessable("One of the tests in your cart is no longer available. Please remove it.");
            }
        }

        // 2. the customer's own family members, in first-mentioned order
        LinkedHashSet<UUID> patientIds = new LinkedHashSet<>();
        req.lines().forEach(l -> patientIds.addAll(l.patientIds()));
        List<PatientDto> people = patients.findOwned(userId, List.copyOf(patientIds));

        // 3. where: a saved, serviceable address (home) or an open centre (lab)
        AddressDto address = null;
        CentreDto centre = null;
        String city;
        if ("home".equals(req.mode())) {
            if (req.addressId() == null) throw BusinessRuleException.unprocessable("Choose a collection address.");
            address = addresses.findOwned(userId, req.addressId())
                .orElseThrow(() -> BusinessRuleException.unprocessable("That address is no longer saved. Please choose another."));
            String pincode = address.pincode();
            city = locations.cityForPincode(locations.cities(), pincode)
                .orElseThrow(() -> BusinessRuleException.unprocessable("We don't serve " + pincode + " yet. Try a nearby pincode."))
                .slug();
        } else {
            if (req.centreId() == null) throw BusinessRuleException.unprocessable("Choose a centre.");
            centre = locations.centre(req.centreId())
                .orElseThrow(() -> BusinessRuleException.unprocessable("That centre is no longer available. Please choose another."));
            city = centre.city();
        }

        // 4. price on the server; refuse if the customer would pay something they didn't see
        List<PricedLine> priced = new ArrayList<>();
        for (int i = 0; i < items.size(); i++) {
            priced.add(new PricedLine(items.get(i).price(), items.get(i).mrp(), req.lines().get(i).patientIds().size()));
        }
        Bill bill = pricing.price(priced, req.couponCode(), req.mode());
        if (req.couponCode() != null && !req.couponCode().isBlank() && !bill.couponResult().ok()) {
            throw BusinessRuleException.conflict("COUPON_INVALID", bill.couponResult().message());
        }
        if (req.expectedTotal() != null && req.expectedTotal().compareTo(bill.total()) != 0) {
            throw BusinessRuleException.conflict("PRICE_CHANGED",
                "Prices have changed since you started checkout. The new total is ₹" + Inr.format(bill.total()) + ".");
        }

        // 5. take a place in the slot (rolled back with the transaction if anything later fails)
        Reservation slot = slots.reserve(req.slotId(), req.mode(), city);

        // 6. save
        Instant now = clock.instant();
        Booking b = new Booking(newCode(), userId, now);
        b.setStatus(BOOKED);
        b.setMode(req.mode());
        b.setCitySlug(city);
        applySlot(b, slot);
        b.setAddress(address);
        b.setCentre(centre);
        b.setMrp(bill.mrp());
        b.setPrice(bill.price());
        b.setDiscount(bill.discount());
        b.setCoupon(bill.coupon());
        b.setCouponCode(bill.couponCode());
        b.setCollectionFee(bill.collectionFee());
        b.setTotal(bill.total());
        b.setPaymentMethod(req.paymentMethod());
        b.setPaid(!"cash".equals(req.paymentMethod())); // payments are mocked: UPI/card count as paid
        for (int i = 0; i < people.size(); i++) {
            PatientDto p = people.get(i);
            b.getPatients().add(new BookingPatient(b, UUID.fromString(p.id()), p.name(), p.age(), p.gender(), p.relation(), i));
        }
        for (int i = 0; i < items.size(); i++) {
            CatalogItemDto item = items.get(i);
            b.getLines().add(new BookingLine(b, item.id(), item.name(), item.kind(), item.price(), item.mrp(), item.fastingHours(),
                req.lines().get(i).patientIds().stream().distinct().toList(), i));
        }
        b.addEvent(BOOKED, b.isPaid() ? "Booking confirmed and paid" : "Booking confirmed · pay at collection", CUSTOMER, now);
        return BookingDto.from(bookings.save(b), List.of());
    }

    @Transactional
    public BookingDto reschedule(UUID userId, String code, String slotId) {
        Booking b = load(userId, code);
        assertChangeable(b);
        if (slotId.equals(b.getSlotDate() + "_" + b.getSlotKey())) return dto(b);
        Reservation slot = slots.reserve(slotId, b.getMode(), b.getCitySlug());
        slots.release(b.getSlotDate(), b.getSlotKey());
        applySlot(b, slot);
        b.addEvent(b.getStatus(), "Rescheduled to " + slot.slot().date() + " · " + slot.slot().start(), CUSTOMER, clock.instant());
        return dto(b);
    }

    @Transactional
    public BookingDto cancel(UUID userId, String code, String reason) {
        Booking b = load(userId, code);
        assertChangeable(b);
        slots.release(b.getSlotDate(), b.getSlotKey());
        b.setStatus(CANCELLED);
        b.setCancelReason(reason.trim());
        b.addEvent(CANCELLED, reason.trim(), CUSTOMER, clock.instant());
        return dto(b);
    }

    /** Free changes while not yet en route, and only until the cutoff before the slot (FAQ promise). */
    private void assertChangeable(Booking b) {
        if (!CHANGEABLE.contains(b.getStatus())) {
            throw BusinessRuleException.conflict("BOOKING_LOCKED", "This booking can no longer be changed.");
        }
        LocalDateTime start = b.getSlotDate().atTime(b.getSlotStart());
        if (slots.now().isAfter(start.minus(changeCutoff))) {
            long minutes = changeCutoff.toMinutes();
            String window = minutes % 60 == 0 ? (minutes / 60) + (minutes == 60 ? " hour" : " hours") : minutes + " minutes";
            throw BusinessRuleException.conflict("TOO_LATE",
                "Bookings can be changed up to " + window + " before the slot. Please contact support for help.");
        }
    }

    private static void applySlot(Booking b, Reservation slot) {
        b.setSlotDate(slot.date());
        b.setSlotKey(slot.key());
        b.setSlotStart(java.time.LocalTime.parse(slot.slot().start()));
        b.setSlotEnd(java.time.LocalTime.parse(slot.slot().end()));
    }

    /** The customer-facing shape, with the codes of any published reports. */
    BookingDto dto(Booking b) {
        return BookingDto.from(b, reports.publishedCodes(List.of(b.getId())).get(b.getId()));
    }

    private Booking load(UUID userId, String code) {
        return bookings.findByCodeAndUserId(code, userId).orElseThrow(() -> NotFoundException.of("Booking", code));
    }

    private String newCode() {
        return PublicCode.generate("BK", bookings::existsByCode);
    }
}
