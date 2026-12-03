package com.rbg.institute.dto.batch;

import com.rbg.institute.enums.BatchStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BatchDto {
    private Long id;
    private Integer batchNumber;
    private String batchName;
    private Long courseId;
    private String courseName;
    private BigDecimal courseFee;
    private LocalDate startDate;
    private LocalDate endDate;
    private String timing;
    private String trainerName;
    private Long trainerUserId;
    private String trainerUserName;
    private Integer maxCapacity;
    private Integer enrolledStudents;
    private Integer availableSeats;
    private BatchStatus status;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
