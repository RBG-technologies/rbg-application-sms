package com.rbg.institute.dto.notification;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LowAttendanceAlertDto {
    private Long studentId;
    private String studentCode;
    private String studentName;
    private Long batchId;
    private Integer batchNumber;
    private String courseName;
    private double currentPercentage;
    private double requiredPercentage;
    private long presentCount;
    private long absentCount;
    private LocalDateTime lastAlertSent;
    private boolean alertSentRecently;
}
