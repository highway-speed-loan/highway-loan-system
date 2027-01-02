package com.highspeedloan.backend.auth.dto;

import com.highspeedloan.backend.auth.entity.ActivityLog;

import java.time.OffsetDateTime;
import java.util.Map;

public record ActivityLogResponse(

        Long id,
        Long userId,
        String userName,
        String userEmail,
        String action,
        String entityType,
        String entityId,
        String description,
        String ipAddress,
        String userAgent,
        Map<String, Object> metadata,
        OffsetDateTime createdAt

) {

    public static ActivityLogResponse from(ActivityLog log) {

        return new ActivityLogResponse(
                log.getId(),

                log.getUser() != null
                        ? log.getUser().getId()
                        : null,

                log.getUser() != null
                        ? log.getUser().getFullName()
                        : null,

                log.getUser() != null
                        ? log.getUser().getEmail()
                        : null,

                log.getAction(),
                log.getEntityType(),
                log.getEntityId(),
                log.getDescription(),
                log.getIpAddress(),
                log.getUserAgent(),
                log.getMetadata(),
                log.getCreatedAt()
        );
    }
}