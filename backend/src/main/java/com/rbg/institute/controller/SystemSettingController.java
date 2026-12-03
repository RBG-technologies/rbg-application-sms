package com.rbg.institute.controller;

import com.rbg.institute.dto.ApiResponse;
import com.rbg.institute.dto.setting.SystemSettingDto;
import com.rbg.institute.dto.setting.UpdateSettingRequest;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.SystemSettingService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@Slf4j
@RestController
@RequestMapping("/api/settings")
@RequiredArgsConstructor
public class SystemSettingController {

    private final SystemSettingService systemSettingService;

    @GetMapping
    @PreAuthorize("hasAuthority('SYSTEM_SETTINGS')")
    public ResponseEntity<ApiResponse<List<SystemSettingDto>>> getAllSettings() {
        log.info("Fetching all system settings");
        List<SystemSettingDto> settings = systemSettingService.getAllSettings();
        return ResponseEntity.ok(ApiResponse.success(settings));
    }

    @GetMapping("/grouped")
    @PreAuthorize("hasAuthority('SYSTEM_SETTINGS')")
    public ResponseEntity<ApiResponse<Map<String, List<SystemSettingDto>>>> getSettingsGroupedByCategory() {
        log.info("Fetching system settings grouped by category");
        Map<String, List<SystemSettingDto>> grouped = systemSettingService.getSettingsGroupedByCategory();
        return ResponseEntity.ok(ApiResponse.success(grouped));
    }

    @GetMapping("/{key}")
    @PreAuthorize("hasAuthority('SYSTEM_SETTINGS')")
    public ResponseEntity<ApiResponse<SystemSettingDto>> getSettingByKey(@PathVariable String key) {
        log.info("Fetching system setting for key: {}", key);
        SystemSettingDto setting = systemSettingService.getSettingByKey(key);
        return ResponseEntity.ok(ApiResponse.success(setting));
    }

    @PutMapping("/{key}")
    @PreAuthorize("hasAuthority('SYSTEM_SETTINGS')")
    public ResponseEntity<ApiResponse<SystemSettingDto>> updateSetting(
            @PathVariable String key,
            @Valid @RequestBody UpdateSettingRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            HttpServletRequest servletRequest) {

        Long userId = userDetails != null ? userDetails.getId() : null;
        String clientIp = extractClientIp(servletRequest);

        log.info("Updating system setting key: {} by user: {} from IP: {}", key, userId, clientIp);
        SystemSettingDto updated = systemSettingService.updateSetting(key, request, userId, clientIp);
        return ResponseEntity.ok(ApiResponse.success("Settings updated successfully.", updated));
    }

    @PutMapping
    @PreAuthorize("hasAuthority('SYSTEM_SETTINGS')")
    public ResponseEntity<ApiResponse<List<SystemSettingDto>>> updateMultipleSettings(
            @RequestBody Map<String, String> settingsMap,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            HttpServletRequest servletRequest) {

        Long userId = userDetails != null ? userDetails.getId() : null;
        String clientIp = extractClientIp(servletRequest);

        log.info("Bulk updating {} system settings by user: {} from IP: {}", settingsMap.size(), userId, clientIp);
        List<SystemSettingDto> updatedList = systemSettingService.updateBatchSettings(settingsMap, userId, clientIp);
        return ResponseEntity.ok(ApiResponse.success("Settings updated successfully.", updatedList));
    }

    private String extractClientIp(HttpServletRequest request) {
        String xf = request.getHeader("X-Forwarded-For");
        if (xf != null && !xf.isBlank() && !"unknown".equalsIgnoreCase(xf)) {
            return xf.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
