package com.healthapp.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.healthapp.entity.AppUser;

/** Mirrors the User interface in frontend/src/app/core/models/user.model.ts. */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record UserDto(String id, String phone, String name, String email) {

    public static UserDto from(AppUser u) {
        return new UserDto(u.getId().toString(), u.getPhone(), u.getName(), u.getEmail());
    }
}
