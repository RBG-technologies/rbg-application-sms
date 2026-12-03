package com.rbg.institute.dto.batch;

import com.rbg.institute.enums.BatchStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Batch360Dto {
    private Long id;
    private Integer batchNumber;
    private String batchName;
    private Long courseId;
    private String courseName;
    private BigDecimal courseFee;
    private LocalDate startDate;
    private LocalDate endDate;
    private String timing;
    private BatchStatus status;

    // Capacity & Trainer
    private Integer maxCapacity;
    private Integer enrolledStudents;
    private Integer availableSeats;
    private Double occupancyPercentage;
    private Long trainerUserId;
    private String trainerUserName;
    private String trainerName;

    // Batch Performance Aggregates
    private Double attendanceRate;
    private Double examAverage;
    private BigDecimal totalFeesReceivable;
    private BigDecimal totalFeesCollected;
    private BigDecimal totalFeesPending;
    private Integer jobGuaranteeCount;

    // Student Roster
    private List<BatchStudentSummaryDto> students;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BatchStudentSummaryDto {
        private Long id;
        private String studentCode;
        private String fullName;
        private String phone;
        private String email;
        private String status;
        private Boolean jobGuarantee;
        private Double attendancePercentage;
        private Double examAverage;
        private BigDecimal feeBalance;
    }
}
