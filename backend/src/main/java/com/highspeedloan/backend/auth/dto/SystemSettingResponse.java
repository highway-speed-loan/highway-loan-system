package com.highspeedloan.backend.auth.dto;

import com.highspeedloan.backend.auth.entity.SystemSetting;

import java.time.OffsetDateTime;

public record SystemSettingResponse(

        Long id,
        String key,
        String value,
        String description,
        String updatedBy,
        OffsetDateTime updatedAt

) {

    public static SystemSettingResponse from(SystemSetting setting) {

        return new SystemSettingResponse(
                setting.getId(),
                setting.getSettingKey(),
                setting.getSettingValue(),
                setting.getDescription(),
                setting.getUpdatedBy() != null
                        ? setting.getUpdatedBy().getEmail()
                        : null,
                setting.getUpdatedAt()
        );
    }
}