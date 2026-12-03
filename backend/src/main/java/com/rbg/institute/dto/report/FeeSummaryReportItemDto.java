package com.rbg.institute.dto.report;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FeeSummaryReportItemDto {
    private Long feeId;
    private Long studentId;
    private String studentCode;
    private String studentName;
    private String courseName;
    private Integer batchNumber;
    private String feeType;
    private BigDecimal totalFee;
    private BigDecimal discountAmount;
    private BigDecimal finalPayable;
    private BigDecimal paidAmount;
    private BigDecimal outstandingBalance;
    private LocalDate dueDate;
    private String status;
}
