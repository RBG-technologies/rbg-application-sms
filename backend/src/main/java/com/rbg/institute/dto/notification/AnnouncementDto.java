package com.rbg.institute.dto.notification;

import com.rbg.institute.enums.AnnouncementStatus;
import com.rbg.institute.enums.AnnouncementTarget;
import com.rbg.institute.enums.NotificationPriority;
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
public class AnnouncementDto {
    private Long id;
    private String title;
    private String message;
    private NotificationPriority priority;
    private AnnouncementTarget targetAudience;
    private Long targetCourseId;
    private String targetCourseName;
    private Long targetBatchId;
    private String targetBatchName;
    private String targetRole;
    private AnnouncementStatus status;
    private LocalDate startDate;
    private LocalDate expiryDate;
    private String createdByUsername;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
