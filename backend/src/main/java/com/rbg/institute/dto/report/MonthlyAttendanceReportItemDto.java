package com.rbg.institute.dto.report;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MonthlyAttendanceReportItemDto {
    private Long studentId;
    private String studentCode;
    private String studentName;
    private String courseName;
    private Integer batchNumber;
    private String monthYear;
    private long workingDays;
    private long presentCount;
    private long absentCount;
    private long leaveCount;
    private Double attendancePercentage;
}
