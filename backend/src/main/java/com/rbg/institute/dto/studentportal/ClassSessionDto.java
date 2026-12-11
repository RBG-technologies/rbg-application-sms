package com.rbg.institute.dto.studentportal;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ClassSessionDto {
    private Long id;
    private Long courseId;
    private String courseName;
    private Long batchId;
    private Integer batchNumber;
    private String batchName;
    private String topic;
    private String description;
    private LocalDate sessionDate;
    private String startTime;
    private String endTime;
    private String trainerName;
    private String meetingUrl;
    private String status;
}

