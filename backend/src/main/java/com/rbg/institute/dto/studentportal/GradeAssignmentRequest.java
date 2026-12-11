package com.rbg.institute.dto.studentportal;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
public class GradeAssignmentRequest {
    @NotNull(message = "Marks are required")
    private BigDecimal marks;
    private String feedback;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SubmissionRowDto {
        private Long submissionId;
        private Long assignmentId;
        private Long studentId;
        private String studentCode;
        private String studentName;
        private String status;
        private LocalDateTime submissionDate;
        private String submissionText;
        private String submissionUrl;
        private BigDecimal marks;
        private String feedback;
    }
}

