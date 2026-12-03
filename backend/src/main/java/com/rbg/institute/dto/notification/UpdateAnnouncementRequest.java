package com.rbg.institute.dto.notification;

import com.rbg.institute.enums.AnnouncementStatus;
import com.rbg.institute.enums.AnnouncementTarget;
import com.rbg.institute.enums.NotificationPriority;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UpdateAnnouncementRequest {

    private String title;
    private String message;
    private NotificationPriority priority;
    private AnnouncementTarget targetAudience;
    private Long targetCourseId;
    private Long targetBatchId;
    private String targetRole;
    private AnnouncementStatus status;
    private LocalDate startDate;
    private LocalDate expiryDate;
}
