package com.rbg.institute.dto.report;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DailyAttendanceReportItemDto {
    private Long attendanceId;
    private Long studentId;
    private String studentCode;
    private String studentName;
    private String courseName;
    private Integer batchNumber;
    private String programType;
    private LocalDate attendanceDate;
    private String status;
    private String remarks;
}
