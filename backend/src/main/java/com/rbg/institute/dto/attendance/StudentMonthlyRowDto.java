package com.rbg.institute.dto.attendance;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudentMonthlyRowDto {
    private Long studentId;
    private String studentCode;
    private String studentName;
    private String courseName;
    private Integer batchNumber;
    // Map of day of month (1..31) -> status abbreviation ("P", "A", "L", "S", "H", "NC", "-")
    private Map<Integer, String> dailyStatus;
    private long presentCount;
    private long absentCount;
    private long leaveCount;
    private Double attendancePercentage;
}
