package com.healthapp.service;

import java.util.Locale;
import java.util.UUID;

import com.healthapp.dto.AccountDtos.AddressDto;
import com.healthapp.dto.AccountDtos.PatientDto;
import com.healthapp.dto.PageDto;
import com.healthapp.dto.StaffBookingDtos.CustomerDetail;
import com.healthapp.dto.StaffBookingDtos.CustomerRef;
import com.healthapp.dto.StaffBookingDtos.CustomerRow;
import com.healthapp.entity.AppUser;
import com.healthapp.exception.NotFoundException;
import com.healthapp.repository.AddressRepository;
import com.healthapp.repository.PatientRepository;
import com.healthapp.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** ADMIN: look up customers (read-only) for support calls. */
@Service
@RequiredArgsConstructor
public class AdminCustomerService {

    private final UserRepository users;
    private final PatientRepository patients;
    private final AddressRepository addresses;
    private final BookingService bookings;

    @Transactional(readOnly = true)
    public PageDto<CustomerRow> search(String q, int page, int size) {
        String like = q == null || q.isBlank() ? null : "%" + q.trim().toLowerCase(Locale.ROOT) + "%";
        return PageDto.of(users.search(like, PageRequest.of(page, size)), u -> new CustomerRow(CustomerRef.from(u), u.getCreatedAt().toString()));
    }

    @Transactional(readOnly = true)
    public CustomerDetail get(UUID id) {
        AppUser u = users.findById(id).orElseThrow(() -> NotFoundException.of("Customer", id));
        return new CustomerDetail(CustomerRef.from(u), u.getCreatedAt().toString(),
            patients.findByUserIdOrderByCreatedAt(id).stream().map(PatientDto::from).toList(),
            addresses.findByUserIdOrderByCreatedAt(id).stream().map(AddressDto::from).toList(),
            bookings.list(id));
    }
}
