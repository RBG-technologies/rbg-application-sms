package com.rbg.institute.dto.onlineexam;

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
public class OnlineExamSummaryDto {
    private Long id;
    private String examName;
    private OnlineExamType examType;
    private Long courseId;
    private String courseName;
    private Long batchId;
    private String batchNumber;
    private String batchName;
    private String subject;
    private LocalDate examDate;
    private Integer durationMinutes;
    private BigDecimal maxMarks;
    private BigDecimal passingMarks;
    private OnlineExamStatus status;
    private Integer totalQuestions;
    private Long totalAssigned;
    private Long totalAttempts;
    private Long submittedCount;
    private LocalDateTime createdAt;
}
