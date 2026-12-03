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
public class OutstandingFeeReportItemDto {
    private Long feeId;
    private Long studentId;
    private String studentCode;
    private String studentName;
    private String courseName;
    private Integer batchNumber;
    private BigDecimal totalPayable;
    private BigDecimal paidAmount;
    private BigDecimal outstandingAmount;
    private LocalDate dueDate;
    private Long daysOverdue;
    private String status;
}
