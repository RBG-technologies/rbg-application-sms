package com.rbg.institute.dto.followup;

import com.rbg.institute.enums.FollowUpStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class StudentFollowUpStatusUpdateRequest {
    @NotNull(message = "Status is required")
    private FollowUpStatus status;
    private String resolutionNotes;
}
