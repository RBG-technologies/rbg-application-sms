package com.rbg.institute.dto.onlineexam;

import com.rbg.institute.enums.QuestionType;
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
public class DescriptiveAnswerEvaluationItemDto {
    private Long answerId;
    private Long questionId;
    private String questionText;
    private QuestionType questionType;
    private BigDecimal maxMarks;
    private String evaluationGuide;
    private String studentAnswerText;
    private BigDecimal marksAwarded;
    private String feedback;
    private String evaluatorName;
    private LocalDateTime evaluatedAt;
    private Boolean isEvaluated;
}
