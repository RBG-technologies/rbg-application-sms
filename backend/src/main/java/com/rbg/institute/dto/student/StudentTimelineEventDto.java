package com.rbg.institute.dto.student;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudentTimelineEventDto {
    private String id;
    private String eventType; // ENROLLMENT, ATTENDANCE, EXAM, FEE_PAYMENT, DOCUMENT_UPLOAD, FOLLOW_UP, CERTIFICATE
    private String title;
    private String description;
    private String status;
    private LocalDateTime timestamp;
    private String iconType; // user, check, quiz, wallet, file, phone, award
    private String badgeColor; // primary, success, warning, info
}
