package com.rbg.institute.dto.onlineexam;

import com.rbg.institute.enums.AttemptResult;
import com.rbg.institute.enums.AttemptStatus;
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
public class StudentExamDetailResultDto {
    private Long attemptId;
    private Long examId;
    private String examName;
    private String subject;
    private String studentName;
    private String studentCode;
    private BigDecimal maxMarks;
    private BigDecimal score;
    private BigDecimal percentage;
    private AttemptResult result;
    private AttemptStatus status;
    private LocalDateTime submittedAt;
    private Boolean isResultPublished;

    @Builder.Default
    private List<StudentQuestionResultDto> questions = new ArrayList<>();
}
