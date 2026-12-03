package com.rbg.institute.service.impl;

import com.rbg.institute.dto.setting.SystemSettingDto;
import com.rbg.institute.dto.setting.UpdateSettingRequest;
import com.rbg.institute.entity.SystemSetting;
import com.rbg.institute.entity.User;
import com.rbg.institute.exception.ResourceNotFoundException;
import com.rbg.institute.repository.SystemSettingRepository;
import com.rbg.institute.repository.UserRepository;
import com.rbg.institute.service.AuditService;
import com.rbg.institute.service.SystemSettingService;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SystemSettingServiceImpl implements SystemSettingService {

    private static final Logger log = LoggerFactory.getLogger(SystemSettingServiceImpl.class);
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[A-Za-z0-9+_.-]+@(.+)$");

    private final SystemSettingRepository systemSettingRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;

    @Override
    @Transactional(readOnly = true)
    @Cacheable(value = "systemSettings", key = "'all'")
    public List<SystemSettingDto> getAllSettings() {
        return systemSettingRepository.findAllByOrderByCategoryAscSettingKeyAsc().stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    @Cacheable(value = "systemSettings", key = "'grouped'")
    public Map<String, List<SystemSettingDto>> getSettingsGroupedByCategory() {
        List<SystemSetting> all = systemSettingRepository.findAllByOrderByCategoryAscSettingKeyAsc();
        Map<String, List<SystemSettingDto>> grouped = new LinkedHashMap<>();

        // Ensure conventional category ordering
        grouped.put("Institute", new ArrayList<>());
        grouped.put("Attendance", new ArrayList<>());
        grouped.put("Exams", new ArrayList<>());
        grouped.put("Application", new ArrayList<>());

        for (SystemSetting setting : all) {
            String category = setting.getCategory() != null ? setting.getCategory() : "Application";
            grouped.computeIfAbsent(category, k -> new ArrayList<>()).add(mapToDto(setting));
        }

        // Clean up any empty categories
        grouped.entrySet().removeIf(entry -> entry.getValue().isEmpty());
        return grouped;
    }

    @Override
    @Transactional(readOnly = true)
    @Cacheable(value = "systemSettings", key = "#key")
    public SystemSettingDto getSettingByKey(String key) {
        SystemSetting setting = systemSettingRepository.findBySettingKey(key)
                .orElseThrow(() -> new ResourceNotFoundException("System setting not found with key: " + key));
        return mapToDto(setting);
    }

    @Override
    @Transactional
    @CacheEvict(value = "systemSettings", allEntries = true)
    public SystemSettingDto updateSetting(String key, UpdateSettingRequest request, Long userId, String ipAddress) {
        if (key == null || key.trim().isEmpty()) {
            throw new IllegalArgumentException("Setting key cannot be empty");
        }
        if (request == null || request.getSettingValue() == null) {
            throw new IllegalArgumentException("Setting value cannot be null");
        }

        SystemSetting setting = systemSettingRepository.findBySettingKey(key.trim())
                .orElseThrow(() -> new ResourceNotFoundException("System setting not found with key: " + key));

        if (Boolean.FALSE.equals(setting.getIsEditable())) {
            throw new IllegalArgumentException("Setting '" + key + "' is read-only and cannot be modified.");
        }

        String newValue = request.getSettingValue().trim();
        validateSettingValue(key.trim(), newValue);

        String oldValue = setting.getSettingValue();

        // Only update and audit if value actually changed
        if (!Objects.equals(oldValue, newValue)) {
            setting.setSettingValue(newValue);
            setting.setUpdatedBy(userId);
            SystemSetting saved = systemSettingRepository.save(setting);

            // Audit the setting change
            String description = String.format("Updated setting %s from '%s' to '%s'", key, oldValue, newValue);
            String oldJson = oldValue != null ? String.format("{\"settingKey\":\"%s\",\"value\":\"%s\"}", key, oldValue) : null;
            String newJson = String.format("{\"settingKey\":\"%s\",\"value\":\"%s\"}", key, newValue);
            auditService.logEvent(
                    userId,
                    "SYSTEM_SETTING_UPDATED",
                    "SystemSetting",
                    key,
                    description,
                    oldJson,
                    newJson,
                    ipAddress,
                    null,
                    "SUCCESS"
            );

            log.info("System setting updated: {} = {} (by user id: {})", key, newValue, userId);
            return mapToDto(saved);
        }

        return mapToDto(setting);
    }

    @Override
    @Transactional
    @CacheEvict(value = "systemSettings", allEntries = true)
    public List<SystemSettingDto> updateBatchSettings(Map<String, String> settings, Long userId, String ipAddress) {
        if (settings == null || settings.isEmpty()) {
            return getAllSettings();
        }

        List<SystemSettingDto> results = new ArrayList<>();
        for (Map.Entry<String, String> entry : settings.entrySet()) {
            UpdateSettingRequest req = UpdateSettingRequest.builder()
                    .settingValue(entry.getValue())
                    .build();
            results.add(updateSetting(entry.getKey(), req, userId, ipAddress));
        }
        return results;
    }

    @Override
    @Transactional(readOnly = true)
    @Cacheable(value = "systemSettings", key = "'dbl_' + #key + '_' + #defaultValue")
    public double getDoubleSetting(String key, double defaultValue) {
        return systemSettingRepository.findBySettingKey(key)
                .map(s -> {
                    try {
                        return Double.parseDouble(s.getSettingValue());
                    } catch (Exception e) {
                        return defaultValue;
                    }
                })
                .orElse(defaultValue);
    }

    @Override
    @Transactional(readOnly = true)
    @Cacheable(value = "systemSettings", key = "'str_' + #key + '_' + #defaultValue")
    public String getStringSetting(String key, String defaultValue) {
        return systemSettingRepository.findBySettingKey(key)
                .map(SystemSetting::getSettingValue)
                .orElse(defaultValue);
    }

    private void validateSettingValue(String key, String value) {
        switch (key) {
            case "attendance.minimum_percentage":
            case "exam.minimum_percentage":
            case "coding.minimum_percentage":
            case "assignment.minimum_percentage":
                try {
                    double val = Double.parseDouble(value);
                    if (val < 0.0 || val > 100.0) {
                        throw new IllegalArgumentException(key + " must be between 0 and 100 percentage");
                    }
                } catch (NumberFormatException e) {
                    throw new IllegalArgumentException(key + " must be a valid numeric percentage between 0 and 100");
                }
                break;

            case "institute.email":
                if (!EMAIL_PATTERN.matcher(value).matches()) {
                    throw new IllegalArgumentException("Invalid email format for institute.email");
                }
                break;

            case "institute.phone":
                if (value.length() < 5 || value.length() > 25) {
                    throw new IllegalArgumentException("Institute phone must be between 5 and 25 characters");
                }
                break;

            case "institute.name":
                if (value.length() < 2 || value.length() > 100) {
                    throw new IllegalArgumentException("Institute name must be between 2 and 100 characters");
                }
                break;

            case "institute.website":
                if (value.length() > 255) {
                    throw new IllegalArgumentException("Website URL must not exceed 255 characters");
                }
                break;

            case "application.default_page_size":
                try {
                    int pageSize = Integer.parseInt(value);
                    if (pageSize <= 0 || pageSize > 500) {
                        throw new IllegalArgumentException("Default page size must be between 1 and 500");
                    }
                } catch (NumberFormatException e) {
                    throw new IllegalArgumentException("Default page size must be a valid positive integer");
                }
                break;

            case "application.currency":
                if (!"INR".equalsIgnoreCase(value) && !"₹".equals(value)) {
                    throw new IllegalArgumentException("The application currently only supports INR currency");
                }
                break;

            default:
                if (value.length() > 255) {
                    throw new IllegalArgumentException("Setting value must not exceed 255 characters");
                }
        }
    }

    private SystemSettingDto mapToDto(SystemSetting setting) {
        String username = null;
        if (setting.getUpdatedBy() != null) {
            username = userRepository.findById(setting.getUpdatedBy())
                    .map(User::getUsername)
                    .orElse(null);
        }

        return SystemSettingDto.builder()
                .id(setting.getId())
                .settingKey(setting.getSettingKey())
                .settingValue(setting.getSettingValue())
                .description(setting.getDescription())
                .category(setting.getCategory() != null ? setting.getCategory() : "Application")
                .dataType(setting.getDataType() != null ? setting.getDataType() : "STRING")
                .isEditable(setting.getIsEditable() != null ? setting.getIsEditable() : true)
                .updatedAt(setting.getUpdatedAt())
                .updatedBy(setting.getUpdatedBy())
                .updatedByUsername(username)
                .build();
    }
}
