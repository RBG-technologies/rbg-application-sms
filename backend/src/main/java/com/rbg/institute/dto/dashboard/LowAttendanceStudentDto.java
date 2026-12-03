package com.rbg.institute.dto.dashboard;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LowAttendanceStudentDto {
    private Long studentId;
    private String studentCode;
    private String studentName;
    private String courseName;
    private Integer batchNumber;
    private Double attendancePercentage;
    private boolean belowThreshold;
    private Double threshold;
}
