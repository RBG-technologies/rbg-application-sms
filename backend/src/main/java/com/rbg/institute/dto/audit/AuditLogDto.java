package com.rbg.institute.dto.audit;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AuditLogDto {
    private Long id;
    private Long userId;
    private String username;
    private String userFullName;
    private String action;
    private String entityName;
    private String entityId;
    private String description;
    private String oldValues;
    private String newValues;
    private String ipAddress;
    private String userAgent;
    private String status;
    private LocalDateTime createdAt;
}
