package com.rbg.institute.dto.notification;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FeeReminderDto {
    private Long studentFeeId;
    private Long studentId;
    private String studentCode;
    private String studentName;
    private String courseName;
    private String batchName;
    private BigDecimal finalAmount;
    private BigDecimal paidAmount;
    private BigDecimal balanceAmount;
    private String feeStatus;
    private LocalDateTime lastReminderSent;
    private boolean reminderSentToday;
}
