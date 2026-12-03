package com.rbg.institute.dto.dashboard;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AttendanceKpiDto {
    private Double overallPercentage;
    private long presentCount;
    private long absentCount;
    private long leaveCount;
}
