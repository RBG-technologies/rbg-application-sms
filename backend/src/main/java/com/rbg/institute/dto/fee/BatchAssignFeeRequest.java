package com.rbg.institute.dto.fee;

import com.rbg.institute.enums.FeeType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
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
public class BatchAssignFeeRequest {

    @NotNull(message = "Batch ID is required")
    private Long batchId;

    @NotNull(message = "Course ID is required")
    private Long courseId;

    @NotNull(message = "Fee type is required")
    private FeeType feeType;

    @NotNull(message = "Original amount is required")
    @DecimalMin(value = "0.01", message = "Original amount must be greater than zero")
    private BigDecimal originalAmount;

    @Builder.Default
    private BigDecimal discountAmount = BigDecimal.ZERO;

    private LocalDate dueDate;

    private String description;
}
