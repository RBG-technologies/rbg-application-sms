package com.rbg.institute.dto.eligibility;

import com.rbg.institute.enums.EligibilityStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RuleEvaluationDto {
    private String ruleType;
    private EligibilityStatus status;
    private boolean eligible;
    private String actualValue;
    private String requiredValue;
    private Double numericActual;
    private Double numericRequired;
    private String reason;
    private String details;
}
