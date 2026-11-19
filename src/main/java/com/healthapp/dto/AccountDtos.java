package com.healthapp.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.healthapp.entity.Address;
import com.healthapp.entity.Patient;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** JSON shapes mirroring Patient and Address in frontend/src/app/core/models/user.model.ts. */
public final class AccountDtos {

    private AccountDtos() {}

    public record PatientDto(String id, String name, int age, String gender, String relation) {
        public static PatientDto from(Patient p) {
            return new PatientDto(p.getId().toString(), p.getName(), p.getAge(), p.getGender(), p.getRelation());
        }
    }

    public record PatientRequest(
        @NotBlank(message = "Enter a name") @Size(max = 100) String name,
        @NotNull(message = "Enter an age") @Min(value = 0, message = "Enter a valid age") @Max(value = 120, message = "Enter a valid age") Integer age,
        @NotNull @Pattern(regexp = "Male|Female|Other", message = "must be Male, Female or Other") String gender,
        @NotNull @Pattern(regexp = "Self|Spouse|Father|Mother|Son|Daughter|Sibling|Other", message = "is not a valid relation") String relation) {}

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record AddressDto(String id, String label, String line1, String line2, String landmark, String city, String pincode) {
        public static AddressDto from(Address a) {
            return new AddressDto(a.getId().toString(), a.getLabel(), a.getLine1(), a.getLine2(), a.getLandmark(), a.getCity(), a.getPincode());
        }
    }

    /** {@code city} is optional and ignored: the server derives it from the pincode. */
    public record AddressRequest(
        @NotNull @Pattern(regexp = "Home|Work|Other", message = "must be Home, Work or Other") String label,
        @NotBlank(message = "Enter the house / flat and building") @Size(max = 200) String line1,
        @Size(max = 200) String line2,
        @Size(max = 200) String landmark,
        @Size(max = 100) String city,
        @NotNull(message = "Enter a valid 6-digit pincode") @Pattern(regexp = "\\d{6}", message = "Enter a valid 6-digit pincode") String pincode) {}

    /** Result of an upsert: the saved record and whether it was newly created (201) or updated (200). */
    public record Saved<T>(T body, boolean created) {}
}
