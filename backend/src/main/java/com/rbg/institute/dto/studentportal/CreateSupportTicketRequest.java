package com.rbg.institute.dto.studentportal;

import com.rbg.institute.enums.NotificationPriority;
import com.rbg.institute.enums.SupportTicketCategory;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CreateSupportTicketRequest {
    private SupportTicketCategory category = SupportTicketCategory.DOUBT;

    @NotBlank(message = "Subject is required")
    @Size(max = 180)
    private String subject;

    @NotBlank(message = "Description is required")
    private String description;

    private Long relatedMaterialId;
    private NotificationPriority priority = NotificationPriority.NORMAL;
}

