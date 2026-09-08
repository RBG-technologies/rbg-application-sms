package com.rbg.institute.dto.question;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateQuestionOptionRequest {
    @NotBlank(message = "Option label is required")
    private String optionLabel;

    @NotBlank(message = "Option text is required")
    private String optionText;

    @Builder.Default
    private Boolean isCorrect = false;

    @Builder.Default
    private Integer sortOrder = 0;
}
