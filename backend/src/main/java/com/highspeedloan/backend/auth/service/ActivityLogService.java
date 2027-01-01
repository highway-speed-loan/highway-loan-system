package com.highspeedloan.backend.auth.service;

import com.highspeedloan.backend.auth.dto.ActivityLogResponse;
import com.highspeedloan.backend.auth.repository.ActivityLogRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ActivityLogService {

    private final ActivityLogRepository activityLogRepository;

    public ActivityLogService(
            ActivityLogRepository activityLogRepository) {

        this.activityLogRepository = activityLogRepository;
    }

    @Transactional(readOnly = true)
    public List<ActivityLogResponse> getActivityLogs(
            Long userId,
            String action) {

        List<ActivityLogResponse> logs =
                activityLogRepository.findAllByOrderByCreatedAtDesc()
                        .stream()
                        .map(ActivityLogResponse::from)
                        .toList();

        return logs.stream()
                .filter(log ->
                        userId == null ||
                                userId.equals(log.userId())
                )
                .filter(log ->
                        action == null ||
                                action.isBlank() ||
                                action.equalsIgnoreCase(log.action())
                )
                .toList();
    }
}