package com.rbg.institute.dto.followup;

import com.rbg.institute.enums.FollowUpPurpose;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;

@Data
public class StudentFollowUpCreateRequest {
    @NotNull(message = "Due date is required")
    private LocalDate dueDate;

    @NotNull(message = "Follow-up purpose is required")
    private FollowUpPurpose purpose;

    private Long assignedToId;
    private String notes;
}
