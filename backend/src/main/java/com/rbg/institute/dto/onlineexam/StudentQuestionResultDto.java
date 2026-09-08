package com.rbg.institute.dto.onlineexam;

import com.rbg.institute.enums.QuestionType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudentQuestionResultDto {
    private Long questionId;
    private Integer questionNumber;
    private String questionText;
    private QuestionType questionType;
    private BigDecimal maxMarks;
    private BigDecimal marksAwarded;
    private Boolean isCorrect;
    private String studentAnswer;
    private List<String> studentSelectedOptions;
    private String explanation;
    private String feedback;
}
