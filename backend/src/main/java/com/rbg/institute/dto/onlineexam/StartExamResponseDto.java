package com.rbg.institute.dto.onlineexam;

import com.rbg.institute.dto.question.QuestionStudentDto;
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
public class StartExamResponseDto {
    private Long attemptId;
    private Long examId;
    private String examName;
    private String subject;
    private Integer durationMinutes;
    private BigDecimal maxMarks;
    private BigDecimal passingMarks;
    private LocalDateTime startedAt;
    private LocalDateTime expiresAt;
    private LocalDateTime serverTime;
    private Long remainingSeconds;
    private AttemptStatus status;

    @Builder.Default
    private List<QuestionStudentDto> questions = new ArrayList<>();

    @Builder.Default
    private List<StudentSavedAnswerDto> savedAnswers = new ArrayList<>();
}
