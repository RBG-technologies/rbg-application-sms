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
import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OnlineExamDto {
    private Long id;
    private String examName;
    private OnlineExamType examType;
    private Long courseId;
    private String courseName;
    private Long batchId;
    private String batchNumber;
    private String batchName;
    private String subject;
    private String description;
    private LocalDate examDate;
    private LocalDateTime startDatetime;
    private LocalDateTime endDatetime;
    private Integer durationMinutes;
    private BigDecimal maxMarks;
    private BigDecimal passingMarks;
    private OnlineExamStatus status;
    private Integer totalQuestions;
    @Builder.Default
    private List<ExamQuestionItemDto> questions = new ArrayList<>();
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
