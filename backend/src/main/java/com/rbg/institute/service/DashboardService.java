package com.rbg.institute.service;

import com.rbg.institute.dto.dashboard.*;
import com.rbg.institute.security.CustomUserDetails;

import java.util.List;

public interface DashboardService {

    DashboardSummaryResponse getDashboardSummary(DashboardFilterRequest filter, CustomUserDetails userDetails);

    AttendanceAnalyticsResponse getAttendanceAnalytics(DashboardFilterRequest filter);

    ExamAnalyticsResponse getExamAnalytics(DashboardFilterRequest filter);

    FeeAnalyticsResponse getFeeAnalytics(DashboardFilterRequest filter);

    List<RecentActivityDto> getRecentActivity(int limit);
}
