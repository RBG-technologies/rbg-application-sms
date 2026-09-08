package com.rbg.institute.dto.onlineexam;

import com.rbg.institute.enums.AttemptResult;
import com.rbg.institute.enums.AttemptStatus;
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
public class SubmitExamResponseDto {
    private Long attemptId;
    private Long examId;
    private String examName;
    private AttemptStatus status;
    private LocalDateTime submittedAt;
    private Integer totalQuestions;
    private Integer answeredCount;
    private Integer unansweredCount;
    private BigDecimal score;
    private BigDecimal percentage;
    private AttemptResult result;
    private String message;
}
