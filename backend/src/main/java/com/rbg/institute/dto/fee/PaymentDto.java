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
public class PaymentDto {
    private Long id;
    private Long studentFeeId;
    private Long studentId;
    private String studentCode;
    private String studentName;
    private String feeDescription;
    private String feeType;
    private BigDecimal amount;
    private BigDecimal previousBalance;
    private BigDecimal remainingBalance;
    private LocalDate paymentDate;
    private PaymentMethod paymentMethod;
    private String transactionReference;
    private String receiptNumber;
    private PaymentStatus status;
    private String voidReason;
    private LocalDateTime voidedAt;
    private String voidedByName;
    private String remarks;
    private LocalDateTime createdAt;
    private String createdByName;
}
