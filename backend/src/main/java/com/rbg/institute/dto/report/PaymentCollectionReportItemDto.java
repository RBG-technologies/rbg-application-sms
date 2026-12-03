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
public class PaymentCollectionReportItemDto {
    private Long paymentId;
    private String receiptNumber;
    private LocalDate paymentDate;
    private Long studentId;
    private String studentCode;
    private String studentName;
    private String courseName;
    private Integer batchNumber;
    private BigDecimal amount;
    private String paymentMethod;
    private String status;
    private String transactionReference;
}
