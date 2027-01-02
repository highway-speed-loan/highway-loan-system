package com.highspeedloan.backend.customer;

import jakarta.validation.constraints.*;
import java.util.Locale;

record CustomerInput(
        @NotBlank @Size(max = 150) String name,
        @NotBlank @Pattern(regexp = "[0-9]{9}[VX]|[0-9]{12}") String nic,
        @NotBlank @Pattern(regexp = "(?:0|[+]94)7[0-9]{8}") String mobile,
        @Email @Size(max = 254) String email,
        @NotBlank @Size(max = 255) String street,
        @NotBlank @Size(max = 100) String city,
        @Size(max = 100) String district) {
    CustomerInput {
        name = clean(name);
        nic = clean(nic).toUpperCase(Locale.ROOT);
        mobile = clean(mobile).replaceAll("[ -]", "").replaceFirst("^[+]94", "0");
        email = clean(email);
        street = clean(street);
        city = clean(city);
        district = clean(district);
    }

    private static String clean(String s) {
        return s == null ? "" : s.strip();
    }
}
