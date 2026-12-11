package com.rbg.institute.dto.studentportal;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class CreateAssignmentRequest {
    @NotBlank(message = "Assignment title is required")
    private String assignmentName;

    private String description;

    @NotNull(message = "Course is required")
    private Long courseId;

    @NotNull(message = "Batch is required")
    private Long batchId;

    private LocalDate assignedDate;

    @NotNull(message = "Due date is required")
    private LocalDate dueDate;

    private BigDecimal maxMarks = new BigDecimal("100.00");
    private Boolean allowSubmission = true;
    private Boolean isPublished = true;
}

