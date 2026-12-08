package com.rbg.institute.controller;

import com.rbg.institute.dto.ApiResponse;
import com.rbg.institute.dto.dashboard.*;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
@PreAuthorize("hasAuthority('DASHBOARD_VIEW')")
public class DashboardController {

    private final DashboardService dashboardService;

    @GetMapping("/summary")
    public ResponseEntity<ApiResponse<DashboardSummaryResponse>> getSummary(
            @ModelAttribute DashboardFilterRequest filter,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        DashboardSummaryResponse summary = dashboardService.getDashboardSummary(filter, userDetails);
        return ResponseEntity.ok(ApiResponse.success("Dashboard summary retrieved successfully", summary));
    }

    @GetMapping("/attendance")
    @PreAuthorize("hasAuthority('ATTENDANCE_VIEW')")
    public ResponseEntity<ApiResponse<AttendanceAnalyticsResponse>> getAttendanceAnalytics(
            @ModelAttribute DashboardFilterRequest filter
    ) {
        AttendanceAnalyticsResponse analytics = dashboardService.getAttendanceAnalytics(filter);
        return ResponseEntity.ok(ApiResponse.success("Attendance analytics retrieved successfully", analytics));
    }

    @GetMapping("/exams")
    @PreAuthorize("hasAuthority('EXAM_VIEW') or hasAuthority('RESULT_VIEW')")
    public ResponseEntity<ApiResponse<ExamAnalyticsResponse>> getExamAnalytics(
            @ModelAttribute DashboardFilterRequest filter
    ) {
        ExamAnalyticsResponse analytics = dashboardService.getExamAnalytics(filter);
        return ResponseEntity.ok(ApiResponse.success("Exam analytics retrieved successfully", analytics));
    }

    @GetMapping("/fees")
    @PreAuthorize("hasAuthority('FEE_VIEW') or hasAuthority('PAYMENT_VIEW')")
    public ResponseEntity<ApiResponse<FeeAnalyticsResponse>> getFeeAnalytics(
            @ModelAttribute DashboardFilterRequest filter
    ) {
        FeeAnalyticsResponse analytics = dashboardService.getFeeAnalytics(filter);
        return ResponseEntity.ok(ApiResponse.success("Fee analytics retrieved successfully", analytics));
    }

    @GetMapping("/recent-activity")
    @PreAuthorize("hasAuthority('ROLE_SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<List<RecentActivityDto>>> getRecentActivity(
            @RequestParam(defaultValue = "15") int limit
    ) {
        List<RecentActivityDto> activity = dashboardService.getRecentActivity(limit);
        return ResponseEntity.ok(ApiResponse.success("Recent activity retrieved successfully", activity));
    }
}
