package com.rbg.institute.dto.eligibility;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EligibilitySummaryDto {
    private long totalEvaluated;
    private long eligibleCount;
    private long notEligibleCount;
    private long notEvaluatedCount;

    private long attendanceFailures;
    private long examFailures;
    private long feeFailures;
    private long jobGuaranteeFailures;
    private long statusFailures;

    private double requiredAttendancePercentage;
    private double requiredExamPercentage;
}
