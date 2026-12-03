package com.rbg.institute.dto.notification;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SendLowAttendanceAlertRequest {
    @NotNull(message = "studentId is required")
    private Long studentId;
    private String customMessage;
}
