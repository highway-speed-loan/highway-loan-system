package com.highspeedloan.backend.auth.controller;

import com.highspeedloan.backend.auth.dto.ActivityLogResponse;
import com.highspeedloan.backend.auth.service.ActivityLogService;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;

import java.util.List;

@RestController
@RequestMapping("/api/admin/activity-logs")
@PreAuthorize("hasRole('OWNER')")
@SecurityRequirement(name = "bearerAuth")
public class ActivityLogController {

    private final ActivityLogService activityLogService;

    public ActivityLogController(
            ActivityLogService activityLogService) {

        this.activityLogService = activityLogService;
    }

    // GET /api/admin/activity-logs
    @GetMapping
    public ResponseEntity<List<ActivityLogResponse>> getActivityLogs(

            @RequestParam(required = false) Long userId,

            @RequestParam(required = false) String action) {

        return ResponseEntity.ok(
                activityLogService.getActivityLogs(userId, action)
        );
    }
}