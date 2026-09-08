package com.rbg.institute.dto.attendance;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AttendanceSummaryDto {
    private long totalCalendarDays;
    private long classDays;
    private long sundays;
    private long holidays;
    private long noClassDays;
    private long present;
    private long absent;
    private long leave;
    private Double attendancePercentage;
}
