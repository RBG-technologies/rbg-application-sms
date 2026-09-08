package com.rbg.institute.dto.fee;

import com.rbg.institute.enums.FeeStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudentFeeProfileDto {
    private Long studentId;
    private String studentCode;
    private String studentName;
    private String studentEmail;
    private String studentPhone;
    private String courseName;
    private String batchName;
    private Boolean jobGuaranteeEnrolled;
    private BigDecimal totalCourseFee;
    private BigDecimal totalJobGuaranteeFee;
    private BigDecimal totalFees;
    private BigDecimal totalPaid;
    private BigDecimal totalBalance;
    private FeeStatus overallStatus;
    private FeeInstallmentDto nextInstallmentDue;
    private List<StudentFeeDto> fees;
    private List<PaymentDto> payments;
}
