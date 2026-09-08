package com.rbg.institute.dto.onlineexam;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudentSavedAnswerDto {
    private Long questionId;
    private String answerText;
    private List<String> selectedOptions;
    private Boolean isMarkedForReview;
}
