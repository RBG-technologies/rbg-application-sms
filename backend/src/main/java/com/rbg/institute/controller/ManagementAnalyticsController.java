package com.rbg.institute.controller;

import com.rbg.institute.dto.ApiResponse;
import com.rbg.institute.dto.analytics.ManagementAnalyticsDto;
import com.rbg.institute.service.ManagementAnalyticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/management/analytics")
@RequiredArgsConstructor
public class ManagementAnalyticsController {

    private final ManagementAnalyticsService analyticsService;

    @GetMapping
    @PreAuthorize("hasAnyAuthority('DASHBOARD_VIEW', 'REPORT_VIEW', 'ROLE_ADMIN', 'ROLE_SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<ManagementAnalyticsDto>> getAnalytics() {
        ManagementAnalyticsDto analytics = analyticsService.getManagementAnalytics();
        return ResponseEntity.ok(ApiResponse.success(analytics));
    }
}
