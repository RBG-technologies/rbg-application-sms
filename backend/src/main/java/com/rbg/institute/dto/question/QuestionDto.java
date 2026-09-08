package com.rbg.institute.dto.question;

import com.rbg.institute.enums.QuestionDifficulty;
import com.rbg.institute.enums.QuestionStatus;
import com.rbg.institute.enums.QuestionType;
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
public class QuestionDto {
    private Long id;
    private Long courseId;
    private String courseName;
    private String subject;
    private String topic;
    private QuestionType questionType;
    private String questionText;
    private QuestionDifficulty difficulty;
    private BigDecimal marks;
    private String explanation;
    private String evaluationGuide;
    private QuestionStatus status;
    @Builder.Default
    private List<QuestionOptionDto> options = new ArrayList<>();
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
