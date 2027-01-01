package com.highspeedloan.backend.auth.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

public record UpdateSettingsRequest(

        @NotEmpty(message = "At least one setting is required")
        List<@Valid SettingItem> settings

) {

    public record SettingItem(

            @NotBlank(message = "Setting key is required")
            @Size(max = 100)
            @Pattern(
                    regexp = "[A-Za-z][A-Za-z0-9_.-]*",
                    message = "Invalid setting key"
            )
            String key,

            @NotNull(message = "Setting value is required")
            String value,

            @Size(max = 500)
            String description

    ) {}
}