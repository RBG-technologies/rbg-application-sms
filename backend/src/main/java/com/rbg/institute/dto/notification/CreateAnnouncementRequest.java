package com.rbg.institute.dto.notification;

import com.rbg.institute.enums.AnnouncementTarget;
import com.rbg.institute.enums.NotificationPriority;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateAnnouncementRequest {

    @NotBlank(message = "Title is required")
    private String title;

    @NotBlank(message = "Message content is required")
    private String message;

    private NotificationPriority priority = NotificationPriority.NORMAL;

    @NotNull(message = "Target audience is required")
    private AnnouncementTarget targetAudience = AnnouncementTarget.ALL;

    private Long targetCourseId;
    private Long targetBatchId;
    private String targetRole;

    private LocalDate startDate;
    private LocalDate expiryDate;
    private Boolean publishImmediately = false;
}
