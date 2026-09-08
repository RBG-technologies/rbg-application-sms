package com.rbg.institute.dto.onlineexam;

import com.rbg.institute.enums.AttemptResult;
import com.rbg.institute.enums.AttemptStatus;
import com.rbg.institute.enums.OnlineExamStatus;
import com.rbg.institute.enums.OnlineExamType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudentAvailableExamDto {
    private Long examId;
    private String examName;
    private OnlineExamType examType;
    private String courseName;
    private String batchNumber;
    private String subject;
    private String description;
    private LocalDate examDate;
    private Integer durationMinutes;
    private BigDecimal maxMarks;
    private BigDecimal passingMarks;
    private Integer totalQuestions;
    private OnlineExamStatus examStatus;

    // Student's attempt information
    private Long attemptId;
    private AttemptStatus attemptStatus;
    private LocalDateTime startedAt;
    private LocalDateTime expiresAt;
    private LocalDateTime submittedAt;
    private BigDecimal score;
    private BigDecimal percentage;
    private AttemptResult result;
    private Boolean isResultPublished;
}
