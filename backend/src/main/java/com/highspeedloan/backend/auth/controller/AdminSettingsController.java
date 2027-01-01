package com.highspeedloan.backend.auth.controller;

import com.highspeedloan.backend.auth.dto.SystemSettingResponse;
import com.highspeedloan.backend.auth.dto.UpdateSettingsRequest;
import com.highspeedloan.backend.auth.service.AdminSettingsService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;

import java.util.List;

@RestController
@RequestMapping("/api/admin/settings")
@PreAuthorize("hasRole('OWNER')")
@SecurityRequirement(name = "bearerAuth")
public class AdminSettingsController {

    private final AdminSettingsService settingsService;

    public AdminSettingsController(AdminSettingsService settingsService) {
        this.settingsService = settingsService;
    }

    // GET /api/admin/settings
    @GetMapping
    public ResponseEntity<List<SystemSettingResponse>> getAllSettings() {

        return ResponseEntity.ok(
                settingsService.getAllSettings()
        );
    }

    // PUT /api/admin/settings
    @PutMapping
    public ResponseEntity<List<SystemSettingResponse>> updateSettings(
            @Valid @RequestBody UpdateSettingsRequest request,
            Authentication authentication,
            HttpServletRequest httpRequest) {

        return ResponseEntity.ok(
                settingsService.updateSettings(
                        request,
                        authentication.getName(),
                        httpRequest
                )
        );
    }
}