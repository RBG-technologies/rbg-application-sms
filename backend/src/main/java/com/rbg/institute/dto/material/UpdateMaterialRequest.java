package com.rbg.institute.dto.material;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class UpdateMaterialRequest {
    @NotBlank(message = "Material title is required")
    @Size(max = 200)
    private String title;

    private String description;

    private Long categoryId;

    @NotNull(message = "Course is required")
    private Long courseId;

    private Long batchId;

    @Size(max = 120)
    private String subject;

    @Size(max = 150)
    private String topic;

    private Boolean isPublished;
    private Boolean isEnabled;
    private LocalDateTime availableFrom;
    private LocalDateTime availableUntil;
}

