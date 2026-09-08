package com.rbg.institute.dto.onlineexam;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EvaluateDescriptiveRequest {

    @NotNull(message = "Answer ID is required")
    private Long answerId;

    @NotNull(message = "Marks awarded is required")
    @DecimalMin(value = "0.0", message = "Marks cannot be negative")
    private BigDecimal marksAwarded;

    private String feedback;
}
