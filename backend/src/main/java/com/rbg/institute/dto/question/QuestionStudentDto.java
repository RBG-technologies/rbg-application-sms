package com.rbg.institute.dto.question;

import com.rbg.institute.enums.QuestionDifficulty;
import com.rbg.institute.enums.QuestionType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/**
 * Question representation sent to students during active exams.
 * SECURITY: NEVER contains isCorrect, explanation, or evaluationGuide.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class QuestionStudentDto {
    private Long id;
    private Integer sortOrder;
    private String subject;
    private String topic;
    private QuestionType questionType;
    private String questionText;
    private QuestionDifficulty difficulty;
    private BigDecimal marks;
    @Builder.Default
    private List<QuestionOptionStudentDto> options = new ArrayList<>();
}
