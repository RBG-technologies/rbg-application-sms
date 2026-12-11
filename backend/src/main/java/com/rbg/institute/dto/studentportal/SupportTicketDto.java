package com.rbg.institute.dto.studentportal;

import com.rbg.institute.enums.NotificationPriority;
import com.rbg.institute.enums.SupportTicketCategory;
import com.rbg.institute.enums.SupportTicketStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SupportTicketDto {
    private Long id;
    private String ticketNumber;
    private Long studentId;
    private String studentCode;
    private String studentName;
    private SupportTicketCategory category;
    private String subject;
    private String description;
    private Long relatedMaterialId;
    private String relatedMaterialTitle;
    private SupportTicketStatus status;
    private NotificationPriority priority;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime resolvedAt;
    private List<ReplyDto> replies;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ReplyDto {
        private Long id;
        private Long responderUserId;
        private String responderName;
        private String responderRole;
        private String message;
        private LocalDateTime createdAt;
    }
}

