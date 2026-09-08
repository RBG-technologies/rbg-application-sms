package com.rbg.institute.dto.fee;

import com.rbg.institute.enums.FeeType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateStudentFeeRequest {

    @NotNull(message = "Student ID is required")
    private Long studentId;

    @NotNull(message = "Fee type is required")
    private FeeType feeType;

    private Long courseId;

    private Long batchId;

    private String description;

    @NotNull(message = "Original amount is required")
    @DecimalMin(value = "0.01", message = "Original amount must be greater than zero")
    private BigDecimal originalAmount;

    @Builder.Default
    private BigDecimal discountAmount = BigDecimal.ZERO;

    private LocalDate dueDate;

    @Valid
    private List<CreateInstallmentItemRequest> installments;
}
