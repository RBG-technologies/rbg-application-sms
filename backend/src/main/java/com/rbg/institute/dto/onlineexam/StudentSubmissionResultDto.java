package com.rbg.institute.dto.onlineexam;

import com.rbg.institute.enums.AttemptResult;
import com.rbg.institute.enums.AttemptStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudentSubmissionResultDto {
    private Long studentId;
    private String studentCode;
    private String studentName;
    private Long attemptId;
    private AttemptStatus status;
    private LocalDateTime startedAt;
    private LocalDateTime submittedAt;
    private BigDecimal score;
    private BigDecimal maxMarks;
    private BigDecimal percentage;
    private AttemptResult result;
    private Boolean needsEvaluation;
}
