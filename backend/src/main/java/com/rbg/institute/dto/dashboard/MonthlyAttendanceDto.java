package com.rbg.institute.dto.dashboard;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MonthlyAttendanceDto {
    private String monthName;
    private int year;
    private int month;
    private Double attendancePercentage;
    private long present;
    private long absent;
    private long leave;
}
