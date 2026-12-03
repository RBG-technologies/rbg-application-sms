package com.rbg.institute.dto.followup;

import com.rbg.institute.enums.FollowUpPurpose;
import com.rbg.institute.enums.FollowUpStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudentFollowUpDto {
    private Long id;
    private Long studentId;
    private String studentName;
    private String studentCode;
    private String studentPhone;
    private Long assignedToId;
    private String assignedToName;
    private LocalDate dueDate;
    private FollowUpPurpose purpose;
    private FollowUpStatus status;
    private String notes;
    private Long createdById;
    private String createdByName;
    private LocalDateTime createdAt;
    private LocalDateTime completedAt;
    private boolean isOverdue;
}
