package com.rbg.institute.dto.fee;

import com.rbg.institute.enums.FeeStatus;
import com.rbg.institute.enums.FeeType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudentFeeDto {
    private Long id;
    private Long studentId;
    private String studentCode;
    private String studentName;
    private String studentPhone;
    private String studentEmail;
    private FeeType feeType;
    private Long courseId;
    private String courseName;
    private Long batchId;
    private String batchName;
    private String description;
    private BigDecimal originalAmount;
    private BigDecimal discountAmount;
    private BigDecimal finalAmount;
    private BigDecimal paidAmount;
    private BigDecimal balanceAmount;
    private LocalDate dueDate;
    private FeeStatus status;
    private List<FeeInstallmentDto> installments;
    private List<PaymentDto> payments;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
