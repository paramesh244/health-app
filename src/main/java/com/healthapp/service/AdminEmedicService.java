package com.healthapp.service;

import java.time.Clock;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.healthapp.dto.StaffBookingDtos.AdminEmedicDto;
import com.healthapp.dto.StaffBookingDtos.CreateEmedicRequest;
import com.healthapp.dto.StaffBookingDtos.StaffBookingView;
import com.healthapp.dto.StaffBookingDtos.UpdateEmedicRequest;
import com.healthapp.dto.StaffDtos.StaffDto;
import com.healthapp.entity.Emedic;
import com.healthapp.entity.StaffAccount;
import com.healthapp.exception.BusinessRuleException;
import com.healthapp.exception.NotFoundException;
import com.healthapp.repository.BookingRepository;
import com.healthapp.repository.CityRepository;
import com.healthapp.repository.EmedicRepository;
import com.healthapp.repository.StaffAccountRepository;
import com.healthapp.util.CurrentStaff;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** ADMIN: eMedic profiles together with their logins, and their workload. */
@Service
@RequiredArgsConstructor
public class AdminEmedicService {

    private final EmedicRepository emedics;
    private final StaffAccountRepository accounts;
    private final StaffAccountService staff;
    private final CityRepository cities;
    private final BookingRepository bookings;
    private final AdminBookingService staffView;
    private final SlotService slots;
    private final AuditService audit;
    private final Clock clock;

    @Transactional(readOnly = true)
    public List<AdminEmedicDto> list() {
        List<Emedic> all = emedics.findAll(org.springframework.data.domain.Sort.by("name"));
        Map<UUID, StaffDto> logins = new HashMap<>();
        accounts.findByEmedicIdIn(all.stream().map(Emedic::getId).toList()).forEach(a -> logins.put(a.getEmedicId(), StaffDto.from(a)));
        Map<UUID, Long> today = new HashMap<>();
        for (Object[] row : bookings.emedicLoad(slots.now().toLocalDate())) today.put((UUID) row[0], (Long) row[1]);
        return all.stream().map(e -> AdminEmedicDto.from(e, logins.get(e.getId()), today.getOrDefault(e.getId(), 0L))).toList();
    }

    /** The profile and an EMEDIC login with a temporary password (changed at first login). */
    @Transactional
    public AdminEmedicDto create(CurrentStaff actor, CreateEmedicRequest req) {
        String city = city(req.city());
        Emedic e = emedics.saveAndFlush(Emedic.create(req.name().trim(), req.phone().trim(), city));
        StaffAccount a = staff.create(req.username(), req.name(), StaffAccount.EMEDIC, e.getId(), req.password(), true);
        AdminEmedicDto dto = AdminEmedicDto.from(e, StaffDto.from(a), 0);
        audit.record(actor, "emedic.create", "emedic", e.getId().toString(), null, dto);
        return dto;
    }

    /** Deactivating stops new assignments and disables the login (existing bookings stay assigned; reassign them). */
    @Transactional
    public AdminEmedicDto update(CurrentStaff actor, UUID id, UpdateEmedicRequest req) {
        Emedic e = load(id);
        StaffAccount a = accounts.findByEmedicId(id).orElse(null);
        AdminEmedicDto before = AdminEmedicDto.from(e, a == null ? null : StaffDto.from(a), 0);
        e.setName(req.name().trim());
        e.setPhone(req.phone().trim());
        e.setCitySlug(city(req.city()));
        e.setActive(req.active());
        if (a != null) {
            a.setName(req.name().trim());
            staff.setActive(a, req.active());
        }
        AdminEmedicDto after = AdminEmedicDto.from(e, a == null ? null : StaffDto.from(a), 0);
        audit.record(actor, "emedic.update", "emedic", id.toString(), before, after);
        return after;
    }

    /** Adds a login to an eMedic who has none (temporary password). 409 if they already have one. */
    @Transactional
    public StaffDto createLogin(CurrentStaff actor, UUID id, String username, String password) {
        Emedic e = load(id);
        if (accounts.findByEmedicId(id).isPresent()) {
            throw BusinessRuleException.conflict("LOGIN_EXISTS", e.getName() + " already has a login. Reset the password instead.");
        }
        StaffAccount a = staff.create(username, e.getName(), StaffAccount.EMEDIC, id, password, true);
        if (!e.isActive()) staff.setActive(a, false);
        StaffDto dto = StaffDto.from(a);
        audit.record(actor, "emedic.create_login", "emedic", id.toString(), null, dto);
        return dto;
    }

    @Transactional
    public StaffDto resetPassword(CurrentStaff actor, UUID id, String password) {
        load(id);
        StaffAccount a = accounts.findByEmedicId(id).orElseThrow(() -> new NotFoundException("This eMedic has no login"));
        return staff.resetPassword(actor, a, password);
    }

    /** Their bookings on a day (default today), earliest first. */
    @Transactional(readOnly = true)
    public List<StaffBookingView> bookings(UUID id, LocalDate date) {
        load(id);
        return bookings.findForEmedicOn(id, date != null ? date : slots.now().toLocalDate()).stream().map(staffView::view).toList();
    }

    private Emedic load(UUID id) {
        return emedics.findById(id).orElseThrow(() -> NotFoundException.of("eMedic", id));
    }

    private String city(String city) {
        if (city == null || city.isBlank()) return null;
        if (!cities.existsById(city.trim())) throw BusinessRuleException.unprocessable("Unknown city: " + city);
        return city.trim();
    }
}
