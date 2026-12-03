package com.rbg.institute.dto.dashboard;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AttendanceAnalyticsResponse {
    private AttendanceKpiDto summary;
    @Builder.Default
    private List<MonthlyAttendanceDto> monthlyTrend = new ArrayList<>();
    @Builder.Default
    private List<LowAttendanceStudentDto> lowAttendanceStudents = new ArrayList<>();
    private Double threshold;
}
