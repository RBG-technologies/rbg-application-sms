package com.rbg.institute.dto.notification;

import com.rbg.institute.enums.NotificationPriority;
import com.rbg.institute.enums.NotificationType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationDto {
    private Long id;
    private Long recipientUserId;
    private Long studentId;
    private String studentCode;
    private String studentName;
    private NotificationType type;
    private String title;
    private String message;
    private NotificationPriority priority;
    private Boolean isRead;
    private String actionUrl;
    private String referenceType;
    private Long referenceId;
    private LocalDateTime createdAt;
    private LocalDateTime readAt;
}
