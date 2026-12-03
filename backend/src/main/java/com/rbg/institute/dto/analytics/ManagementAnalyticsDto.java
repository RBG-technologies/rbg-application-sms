package com.rbg.institute.dto.analytics;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ManagementAnalyticsDto {
    private long totalStudents;
    private long activeStudents;
    private long completedStudents;
    private long droppedStudents;
    private long placedStudents;

    private double completionRate;
    private double placementRate;
    private double dropoutRate;
    private double averageAttendanceRate;
    private double averageExamScore;

    private BigDecimal totalRevenueReceivable;
    private BigDecimal totalRevenueCollected;
    private BigDecimal totalRevenueOutstanding;

    private List<CoursePerformanceSummaryDto> courseSummaries;
    private List<BatchOccupancySummaryDto> batchOccupancies;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CoursePerformanceSummaryDto {
        private Long courseId;
        private String courseName;
        private long totalStudents;
        private long activeStudents;
        private double averageAttendance;
        private double averageExamScore;
        private BigDecimal totalFeesCollected;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BatchOccupancySummaryDto {
        private Long batchId;
        private Integer batchNumber;
        private String batchName;
        private String courseName;
        private int maxCapacity;
        private int enrolledStudents;
        private int availableSeats;
        private double occupancyPercentage;
        private String trainerName;
        private String status;
    }
}
