package com.rbg.institute.dto.onlineexam;

import jakarta.validation.constraints.NotEmpty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SelectQuestionsRequest {

    @NotEmpty(message = "At least one question must be selected")
    private List<Long> questionIds;
}
