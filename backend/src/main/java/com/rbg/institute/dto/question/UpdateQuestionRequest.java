package com.rbg.institute.dto.question;

import com.rbg.institute.enums.QuestionDifficulty;
import com.rbg.institute.enums.QuestionStatus;
import com.rbg.institute.enums.QuestionType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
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
public class UpdateQuestionRequest {

    @NotNull(message = "Course is required")
    private Long courseId;

    @NotBlank(message = "Subject is required")
    private String subject;

    @NotBlank(message = "Topic is required")
    private String topic;

    @NotNull(message = "Question type is required")
    private QuestionType questionType;

    @NotBlank(message = "Question text is required")
    private String questionText;

    private QuestionDifficulty difficulty;

    @NotNull(message = "Marks must be specified")
    @DecimalMin(value = "0.5", message = "Marks must be at least 0.5")
    private BigDecimal marks;

    private String explanation;

    private String evaluationGuide;

    private QuestionStatus status;

    @Valid
    @Builder.Default
    private List<CreateQuestionOptionRequest> options = new ArrayList<>();
}
