package com.healthapp.service;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.healthapp.config.AppProperties;
import com.healthapp.config.CacheConfig;
import com.healthapp.dto.AdminDtos.AdminCouponDto;
import com.healthapp.dto.AdminDtos.BlackoutDto;
import com.healthapp.dto.AdminDtos.BlackoutRequest;
import com.healthapp.dto.AdminDtos.CouponRequest;
import com.healthapp.dto.AdminDtos.SlotTemplateDto;
import com.healthapp.dto.AdminDtos.SlotTemplateRequest;
import com.healthapp.dto.AdminDtos.SlotUsageDto;
import com.healthapp.entity.Coupon;
import com.healthapp.entity.SlotBlackout;
import com.healthapp.entity.SlotTemplate;
import com.healthapp.entity.SlotUsage;
import com.healthapp.exception.BusinessRuleException;
import com.healthapp.exception.NotFoundException;
import com.healthapp.repository.BookingRepository;
import com.healthapp.repository.CityRepository;
import com.healthapp.repository.CouponRepository;
import com.healthapp.repository.SlotBlackoutRepository;
import com.healthapp.repository.SlotTemplateRepository;
import com.healthapp.repository.SlotUsageRepository;
import com.healthapp.util.CurrentStaff;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** ADMIN: coupons and collection slots (templates, blackout days, usage). Every change is audited. */
@Service
@RequiredArgsConstructor
public class AdminReferenceService {

    private final CouponRepository coupons;
    private final BookingRepository bookings;
    private final SlotTemplateRepository templates;
    private final SlotBlackoutRepository blackouts;
    private final SlotUsageRepository usage;
    private final CityRepository cities;
    private final SlotService slots;
    private final AuditService audit;
    private final AppProperties props;

    // ---- coupons ----

    @Transactional(readOnly = true)
    public List<AdminCouponDto> coupons() {
        Map<String, Long> used = new HashMap<>();
        for (Object[] row : bookings.couponUsage()) used.put((String) row[0], (Long) row[1]);
        return coupons.findAllByOrderBySortOrder().stream().map(c -> AdminCouponDto.from(c, used.getOrDefault(c.getCode(), 0L))).toList();
    }

    /** Codes are permanent (bookings keep them); a coupon is retired by deactivating it or ending its validity. */
    @CacheEvict(value = CacheConfig.COUPONS, allEntries = true)
    @Transactional
    public AdminCouponDto saveCoupon(CurrentStaff actor, String code, CouponRequest req, boolean create) {
        if (!code.equals(req.code())) throw BusinessRuleException.unprocessable("The code in the URL and the body differ.");
        if ("percent".equals(req.type()) && req.value().compareTo(java.math.BigDecimal.valueOf(100)) > 0) {
            throw BusinessRuleException.unprocessable("A percentage discount can't be above 100.");
        }
        if (req.validFrom() != null && req.validTo() != null && !req.validFrom().isBefore(req.validTo())) {
            throw BusinessRuleException.unprocessable("validFrom must be before validTo.");
        }
        Coupon c = coupons.findById(code).orElse(null);
        if (create && c != null) throw BusinessRuleException.conflict("CODE_TAKEN", "The coupon " + code + " already exists.");
        if (!create && c == null) throw NotFoundException.of("Coupon", code);
        long used = bookings.countByCouponCode(code);
        AdminCouponDto before = c == null ? null : AdminCouponDto.from(c, used);
        if (c == null) c = new Coupon(code);
        c.setTitle(req.title().trim());
        c.setDescription(req.description().trim());
        c.setDiscountType(req.type());
        c.setDiscountValue(req.value());
        c.setMaxDiscount(req.maxDiscount());
        c.setMinOrder(req.minOrder());
        c.setValidFrom(req.validFrom());
        c.setValidTo(req.validTo());
        c.setSortOrder(req.sortOrder());
        c.setActive(req.active());
        AdminCouponDto after = AdminCouponDto.from(coupons.saveAndFlush(c), used);
        audit.record(actor, create ? "coupon.create" : "coupon.update", "coupon", code, before, after);
        return after;
    }

    // ---- slot templates ----

    @Transactional(readOnly = true)
    public List<SlotTemplateDto> templates() {
        return templates.findAllByOrderByModeAscStartTimeAsc().stream().map(SlotTemplateDto::from).toList();
    }

    /** Lowering the capacity never cancels bookings; the slot just stops taking new ones. Ids are permanent (bookings use them). */
    @Transactional
    public SlotTemplateDto saveTemplate(CurrentStaff actor, String id, SlotTemplateRequest req, boolean create) {
        if (!id.equals(req.id())) throw BusinessRuleException.unprocessable("The id in the URL and the body differ.");
        if ("express".equals(id)) throw BusinessRuleException.unprocessable("\"express\" is reserved for same-day express visits.");
        if (!req.end().isAfter(req.start())) throw BusinessRuleException.unprocessable("The slot must end after it starts.");
        String city = blankToNull(req.city());
        if (city != null && !cities.existsById(city)) throw BusinessRuleException.unprocessable("Unknown city: " + city);
        SlotTemplate t = templates.findById(id).orElse(null);
        if (create && t != null) throw BusinessRuleException.conflict("ID_TAKEN", "The slot " + id + " already exists.");
        if (!create && t == null) throw NotFoundException.of("Slot template", id);
        SlotTemplateDto before = t == null ? null : SlotTemplateDto.from(t);
        if (t == null) t = new SlotTemplate(id, req.mode(), city, req.weekdays(), req.start(), req.end(), req.capacity());
        t.setMode(req.mode());
        t.setCitySlug(city);
        t.setWeekdays((short) req.weekdays());
        t.setStartTime(req.start());
        t.setEndTime(req.end());
        t.setCapacity(req.capacity());
        t.setActive(req.active());
        SlotTemplateDto after = SlotTemplateDto.from(templates.saveAndFlush(t));
        audit.record(actor, create ? "slot_template.create" : "slot_template.update", "slot_template", id, before, after);
        return after;
    }

    // ---- blackouts ----

    @Transactional(readOnly = true)
    public List<BlackoutDto> blackouts() {
        return blackouts.findByDateGreaterThanEqualOrderByDate(slots.now().toLocalDate()).stream().map(BlackoutDto::from).toList();
    }

    /** Existing bookings on that day are kept; contact those customers (the booking list filters by date). */
    @Transactional
    public BlackoutDto addBlackout(CurrentStaff actor, BlackoutRequest req) {
        String city = blankToNull(req.city());
        if (city != null && !cities.existsById(city)) throw BusinessRuleException.unprocessable("Unknown city: " + city);
        BlackoutDto after = BlackoutDto.from(blackouts.saveAndFlush(new SlotBlackout(req.date(), blankToNull(req.mode()), city, req.reason().trim())));
        audit.record(actor, "blackout.create", "slot_blackout", after.id(), null, after);
        return after;
    }

    @Transactional
    public void removeBlackout(CurrentStaff actor, UUID id) {
        SlotBlackout b = blackouts.findById(id).orElseThrow(() -> NotFoundException.of("Blackout", id));
        audit.record(actor, "blackout.delete", "slot_blackout", id.toString(), BlackoutDto.from(b), null);
        blackouts.delete(b);
    }

    // ---- usage ----

    /** Every slot that has bookings or is offered on the day, with its capacity and the places taken. */
    @Transactional(readOnly = true)
    public List<SlotUsageDto> usage(LocalDate date) {
        Map<String, Integer> booked = new HashMap<>();
        for (SlotUsage u : usage.findBetween(date, date)) booked.put(u.getId().getSlotKey(), u.getBookedCount());
        int weekdayBit = 1 << (date.getDayOfWeek().getValue() - 1);
        List<SlotUsageDto> out = new ArrayList<>();
        for (SlotTemplate t : templates.findAllByOrderByModeAscStartTimeAsc()) {
            boolean offered = t.isActive() && (t.getWeekdays() & weekdayBit) != 0;
            int n = booked.getOrDefault(t.getId(), 0);
            if (offered || n > 0) {
                out.add(new SlotUsageDto(t.getId(), t.getMode(), t.getCitySlug(), t.getStartTime().toString(), t.getEndTime().toString(),
                    offered ? t.getCapacity() : 0, n));
            }
        }
        int express = booked.getOrDefault("express", 0);
        AppProperties.Slots rules = props.slots();
        out.add(new SlotUsageDto("express", "home", null, LocalTime.of(rules.expressFromHour(), 0).toString(),
            LocalTime.of(rules.expressToHour(), 0).toString(), rules.expressCapacity(), express));
        return out;
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
