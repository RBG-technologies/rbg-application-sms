package com.rbg.institute.dto.fee;

import com.rbg.institute.enums.PaymentMethod;
import com.rbg.institute.enums.PaymentStatus;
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
public class PaymentReceiptDto {
    private String instituteName;
    private String instituteAddress;
    private String institutePhone;
    private String receiptNumber;
    private Long paymentId;
    private Long studentId;
    private String studentCode;
    private String studentName;
    private String studentEmail;
    private String studentPhone;
    private String courseName;
    private String batchName;
    private String feeType;
    private String feeDescription;
    private LocalDate paymentDate;
    private PaymentMethod paymentMethod;
    private String transactionReference;
    private BigDecimal amountPaid;
    private BigDecimal previousBalance;
    private BigDecimal remainingBalance;
    private String collectedBy;
    private PaymentStatus status;
    private String remarks;
    private LocalDateTime issuedAt;
}
