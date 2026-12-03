package com.rbg.institute.dto.eligibility;

import com.rbg.institute.enums.EligibilityContext;
import com.rbg.institute.enums.EligibilityStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudentEligibilityDto {
    private Long studentId;
    private String studentCode;
    private String studentName;
    private String phone;
    private String email;
    private Long courseId;
    private String courseName;
    private Long batchId;
    private Integer batchNumber;
    private String studentStatus;

    private EligibilityContext context;
    private EligibilityStatus overallStatus;
    private boolean overallEligible;

    private RuleEvaluationDto attendance;
    private RuleEvaluationDto exam;
    private RuleEvaluationDto fees;
    private RuleEvaluationDto jobGuarantee;
    private RuleEvaluationDto studentStatusCheck;

    @Builder.Default
    private List<String> reasons = new ArrayList<>();

    private LocalDateTime evaluatedAt;
}
