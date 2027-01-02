package com.highspeedloan.backend.common.audit;

import com.highspeedloan.backend.auth.entity.ActivityLog;
import com.highspeedloan.backend.auth.entity.User;
import com.highspeedloan.backend.auth.repository.ActivityLogRepository;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

@Service
public class AuditLogService {

    private final ActivityLogRepository activityLogRepository;

    public AuditLogService(ActivityLogRepository activityLogRepository) {
        this.activityLogRepository = activityLogRepository;
    }

    @Transactional
    public void log(
            User user,
            String action,
            String entityType,
            String entityId,
            String description,
            HttpServletRequest request,
            Map<String, Object> metadata) {

        ActivityLog activityLog = new ActivityLog();

        activityLog.setUser(user);
        activityLog.setAction(action);
        activityLog.setEntityType(entityType);
        activityLog.setEntityId(entityId);
        activityLog.setDescription(description);

        if (request != null) {
            activityLog.setIpAddress(request.getRemoteAddr());
            activityLog.setUserAgent(request.getHeader("User-Agent"));
        }

        activityLog.setMetadata(metadata);

        activityLogRepository.save(activityLog);
    }

    // Convenient method for events without additional metadata
    @Transactional
    public void log(
            User user,
            String action,
            String entityType,
            String entityId,
            String description,
            HttpServletRequest request) {

        log(
                user,
                action,
                entityType,
                entityId,
                description,
                request,
                null
        );
    }
}
