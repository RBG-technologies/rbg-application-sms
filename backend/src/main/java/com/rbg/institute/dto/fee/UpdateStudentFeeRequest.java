package com.rbg.institute.dto.fee;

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
public class UpdateStudentFeeRequest {

    private BigDecimal discountAmount;

    private LocalDate dueDate;

    private String description;
}
