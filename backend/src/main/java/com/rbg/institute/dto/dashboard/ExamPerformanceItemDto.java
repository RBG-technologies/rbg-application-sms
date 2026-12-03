package com.rbg.institute.dto.dashboard;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExamPerformanceItemDto {
    private Long examId;
    private String examName;
    private Double averagePercentage;
    private Double passPercentage;
    private Double failPercentage;
    private long passedCount;
    private long failedCount;
    private long totalAttempts;
}
