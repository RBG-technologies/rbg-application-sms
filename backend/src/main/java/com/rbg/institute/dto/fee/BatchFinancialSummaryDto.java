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
public class BatchFinancialSummaryDto {
    private Long batchId;
    private String batchName;
    private Long courseId;
    private String courseName;
    private int totalStudents;
    private BigDecimal totalFees;
    private BigDecimal totalCollected;
    private BigDecimal totalOutstanding;
    private int fullyPaidStudents;
    private int partiallyPaidStudents;
    private int unpaidStudents;
    private int overdueStudents;
}
