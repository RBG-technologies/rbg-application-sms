package com.rbg.institute.dto.fee;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CourseFinancialSummaryDto {
    private Long courseId;
    private String courseName;
    private int totalStudents;
    private BigDecimal totalFees;
    private BigDecimal totalCollected;
    private BigDecimal totalOutstanding;
}
