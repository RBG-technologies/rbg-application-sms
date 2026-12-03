package com.rbg.institute.dto.batch;

import com.rbg.institute.enums.BatchStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateBatchRequest {

    @NotNull(message = "Batch number is required")
    @Positive(message = "Batch number must be a positive number")
    private Integer batchNumber;

    @NotBlank(message = "Batch name is required")
    @Size(max = 100, message = "Batch name cannot exceed 100 characters")
    private String batchName;

    @NotNull(message = "Course ID is required")
    private Long courseId;

    @NotNull(message = "Start date is required")
    private LocalDate startDate;

    private LocalDate endDate;

    @NotBlank(message = "Timing is required")
    @Size(max = 50, message = "Timing cannot exceed 50 characters")
    private String timing;

    @Size(max = 100, message = "Trainer name cannot exceed 100 characters")
    private String trainerName;

    private Long trainerUserId;

    @Builder.Default
    private Integer maxCapacity = 30;

    @Builder.Default
    private BatchStatus status = BatchStatus.PLANNED;
}
