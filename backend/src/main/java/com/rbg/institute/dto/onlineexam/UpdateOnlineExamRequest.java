package com.rbg.institute.dto.onlineexam;

import com.rbg.institute.enums.OnlineExamStatus;
import com.rbg.institute.enums.OnlineExamType;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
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
public class UpdateOnlineExamRequest {

    @NotBlank(message = "Exam name is required")
    private String examName;

    private OnlineExamType examType;

    @NotNull(message = "Course is required")
    private Long courseId;

    @NotNull(message = "Batch is required")
    private Long batchId;

    private String subject;

    private String description;

    @NotNull(message = "Exam date is required")
    private LocalDate examDate;

    private LocalDateTime startDatetime;

    private LocalDateTime endDatetime;

    @NotNull(message = "Duration in minutes is required")
    @Min(value = 1, message = "Duration must be at least 1 minute")
    private Integer durationMinutes;

    private BigDecimal passingMarks;

    private OnlineExamStatus status;
}
