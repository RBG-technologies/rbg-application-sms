package com.rbg.institute.dto.notification;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SendFeeReminderRequest {
    @NotNull(message = "studentFeeId is required")
    private Long studentFeeId;
    private String customMessage;
}
