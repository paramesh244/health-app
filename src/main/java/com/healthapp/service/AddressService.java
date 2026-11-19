package com.healthapp.service;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.healthapp.dto.AccountDtos.AddressDto;
import com.healthapp.dto.AccountDtos.AddressRequest;
import com.healthapp.dto.AccountDtos.Saved;
import com.healthapp.dto.LocationDtos.CityDto;
import com.healthapp.entity.Address;
import com.healthapp.exception.BusinessRuleException;
import com.healthapp.exception.NotFoundException;
import com.healthapp.repository.AddressRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AddressService {

    static final int MAX_ADDRESSES = 20;

    private final AddressRepository addresses;
    private final LocationService locations;
    private final Clock clock;

    @Transactional(readOnly = true)
    public List<AddressDto> list(UUID userId) {
        return addresses.findByUserIdOrderByCreatedAt(userId).stream().map(AddressDto::from).toList();
    }

    @Transactional(readOnly = true)
    public java.util.Optional<AddressDto> findOwned(UUID userId, UUID id) {
        return addresses.findById(id).filter(a -> a.getUserId().equals(userId)).map(AddressDto::from);
    }

    /** Creates or updates; the pincode must be serviceable and decides the city. */
    @Transactional
    public Saved<AddressDto> upsert(UUID userId, UUID id, AddressRequest req) {
        CityDto city = locations.cityForPincode(locations.cities(), req.pincode())
            .orElseThrow(() -> BusinessRuleException.unprocessable("We don't serve " + req.pincode() + " yet. Try a nearby pincode."));
        Instant now = clock.instant();
        Address a = addresses.findById(id).orElse(null);
        if (a != null && !a.getUserId().equals(userId)) throw NotFoundException.of("Address", id);
        boolean created = a == null;
        if (created && addresses.countByUserId(userId) >= MAX_ADDRESSES) {
            throw BusinessRuleException.unprocessable("You can save up to " + MAX_ADDRESSES + " addresses.");
        }
        if (created) a = new Address(id, userId, now);
        a.setLabel(req.label());
        a.setLine1(req.line1().trim());
        a.setLine2(blankToNull(req.line2()));
        a.setLandmark(blankToNull(req.landmark()));
        a.setCity(city.name());
        a.setPincode(req.pincode());
        a.setUpdatedAt(now);
        return new Saved<>(AddressDto.from(addresses.save(a)), created);
    }

    @Transactional
    public void delete(UUID userId, UUID id) {
        Address a = addresses.findById(id).filter(x -> x.getUserId().equals(userId))
            .orElseThrow(() -> NotFoundException.of("Address", id));
        addresses.delete(a);
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
