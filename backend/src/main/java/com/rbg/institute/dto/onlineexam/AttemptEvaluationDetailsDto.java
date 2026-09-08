package com.rbg.institute.dto.onlineexam;

import com.rbg.institute.enums.AttemptResult;
import com.rbg.institute.enums.AttemptStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AttemptEvaluationDetailsDto {
    private Long attemptId;
    private Long examId;
    private String examName;
    private Long studentId;
    private String studentCode;
    private String studentName;
    private AttemptStatus status;
    private BigDecimal score;
    private BigDecimal maxMarks;
    private BigDecimal percentage;
    private AttemptResult result;
    private LocalDateTime submittedAt;

    @Builder.Default
    private List<DescriptiveAnswerEvaluationItemDto> descriptiveAnswers = new ArrayList<>();
}
