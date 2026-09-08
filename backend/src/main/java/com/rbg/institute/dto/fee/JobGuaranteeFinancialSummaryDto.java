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
public class JobGuaranteeFinancialSummaryDto {
    private int enrolledStudents;
    private BigDecimal totalFees;
    private BigDecimal totalCollected;
    private BigDecimal totalOutstanding;
    private int fullyPaidStudents;
    private int partiallyPaidStudents;
    private int unpaidStudents;
}
