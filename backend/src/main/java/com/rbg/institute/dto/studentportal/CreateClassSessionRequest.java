package com.rbg.institute.dto.studentportal;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;

@Data
public class CreateClassSessionRequest {
    @NotNull(message = "Course is required")
    private Long courseId;

    @NotNull(message = "Batch is required")
    private Long batchId;

    @NotBlank(message = "Class topic is required")
    private String topic;

    private String description;

    @NotNull(message = "Session date is required")
    private LocalDate sessionDate;

    @NotBlank(message = "Start time is required")
    private String startTime;

    @NotBlank(message = "End time is required")
    private String endTime;

    private String trainerName;
    private String meetingUrl;
}

