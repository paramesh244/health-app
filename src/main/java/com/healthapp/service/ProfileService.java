package com.healthapp.service;

import java.time.Clock;
import java.util.UUID;

import com.healthapp.dto.UserDto;
import com.healthapp.entity.AppUser;
import com.healthapp.exception.NotFoundException;
import com.healthapp.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ProfileService {

    private final UserRepository users;
    private final Clock clock;

    @Transactional(readOnly = true)
    public UserDto get(UUID userId) {
        return UserDto.from(load(userId));
    }

    /** Null fields are left unchanged; a blank email clears it. */
    @Transactional
    public UserDto update(UUID userId, String name, String email) {
        AppUser user = load(userId);
        if (name != null) user.setName(name.trim());
        if (email != null) user.setEmail(email.isBlank() ? null : email.trim().toLowerCase());
        user.setUpdatedAt(clock.instant());
        return UserDto.from(user);
    }

    private AppUser load(UUID userId) {
        return users.findById(userId).orElseThrow(() -> new NotFoundException("Account not found"));
    }
}
