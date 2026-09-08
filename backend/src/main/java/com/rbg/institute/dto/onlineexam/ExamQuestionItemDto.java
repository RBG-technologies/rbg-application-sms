package com.rbg.institute.dto.onlineexam;

import com.rbg.institute.dto.question.QuestionOptionDto;
import com.rbg.institute.enums.QuestionDifficulty;
import com.rbg.institute.enums.QuestionType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExamQuestionItemDto {
    private Long id;
    private Long questionId;
    private Integer sortOrder;
    private BigDecimal marks;
    private String subject;
    private String topic;
    private QuestionType questionType;
    private String questionText;
    private QuestionDifficulty difficulty;
    private String explanation;
    private String evaluationGuide;
    @Builder.Default
    private List<QuestionOptionDto> options = new ArrayList<>();
}
