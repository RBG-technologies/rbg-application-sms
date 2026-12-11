package com.rbg.institute.dto.studentportal;

import com.rbg.institute.enums.SupportTicketStatus;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ReplySupportTicketRequest {
    @NotBlank(message = "Reply message is required")
    private String message;

    private SupportTicketStatus updateStatus;
}

