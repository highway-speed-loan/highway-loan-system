package com.highspeedloan.backend.auth.service;

import com.highspeedloan.backend.auth.dto.SystemSettingResponse;
import com.highspeedloan.backend.auth.dto.UpdateSettingsRequest;
import com.highspeedloan.backend.auth.entity.SystemSetting;
import com.highspeedloan.backend.auth.entity.User;
import com.highspeedloan.backend.auth.repository.SystemSettingRepository;
import com.highspeedloan.backend.auth.repository.UserRepository;
import com.highspeedloan.backend.common.audit.AuditLogService;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class AdminSettingsService {

    private final SystemSettingRepository settingRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;

    public AdminSettingsService(
            SystemSettingRepository settingRepository,
            UserRepository userRepository,
            AuditLogService auditLogService) {

        this.settingRepository = settingRepository;
        this.userRepository = userRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<SystemSettingResponse> getAllSettings() {

        return settingRepository.findAllByOrderBySettingKeyAsc()
                .stream()
                .map(SystemSettingResponse::from)
                .toList();
    }

    @Transactional
    public List<SystemSettingResponse> updateSettings(
            UpdateSettingsRequest request,
            String actorEmail,
            HttpServletRequest httpRequest) {

        User actor = userRepository.findByEmail(actorEmail)
                .orElseThrow(() ->
                        new IllegalStateException(
                                "Authenticated administrator not found."
                        )
                );

        Set<String> processedKeys = new HashSet<>();
        List<SystemSetting> updatedSettings = new ArrayList<>();

        for (UpdateSettingsRequest.SettingItem item : request.settings()) {

            String key = item.key().trim().toUpperCase(Locale.ROOT);

            if (!processedKeys.add(key)) {
                throw new IllegalArgumentException(
                        "Duplicate setting key: " + key
                );
            }

            SystemSetting setting = settingRepository
                    .findBySettingKey(key)
                    .orElseGet(SystemSetting::new);

            setting.setSettingKey(key);
            setting.setSettingValue(item.value());
            setting.setDescription(item.description());
            setting.setUpdatedBy(actor);

            updatedSettings.add(setting);
        }

        List<SystemSetting> savedSettings =
                settingRepository.saveAll(updatedSettings);

        for (SystemSetting setting : savedSettings) {

            auditLogService.log(
                    actor,
                    "SYSTEM_SETTING_UPDATED",
                    "SYSTEM_SETTING",
                    setting.getSettingKey(),
                    "Updated system setting: " + setting.getSettingKey(),
                    httpRequest
            );
        }

        return savedSettings.stream()
                .map(SystemSettingResponse::from)
                .toList();
    }
}