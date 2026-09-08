package com.rbg.institute.dto.question;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class QuestionOptionStudentDto {
    private Long id;
    private String optionLabel;
    private String optionText;
    private Integer sortOrder;
}
