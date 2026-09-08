package com.rbg.institute.dto.onlineexam;

import com.rbg.institute.enums.OnlineExamStatus;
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
public class ExamResultsSummaryDto {
    private Long examId;
    private String examName;
    private String courseName;
    private String batchNumber;
    private String subject;
    private BigDecimal maxMarks;
    private BigDecimal passingMarks;
    private OnlineExamStatus status;

    private Long totalStudents;
    private Long attemptedCount;
    private Long notAttemptedCount;
    private Long inProgressCount;
    private Long submittedCount;
    private Long passedCount;
    private Long failedCount;
    private BigDecimal averagePercentage;
    private BigDecimal highestScore;
    private BigDecimal lowestScore;

    @Builder.Default
    private List<StudentSubmissionResultDto> studentResults = new ArrayList<>();
}
