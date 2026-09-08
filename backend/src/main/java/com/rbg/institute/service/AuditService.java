package com.rbg.institute.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.rbg.institute.entity.AuditLog;
import com.rbg.institute.repository.AuditLogRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

@Service
@RequiredArgsConstructor
public class AuditService {

    private static final Logger log = LoggerFactory.getLogger(AuditService.class);
    private final AuditLogRepository auditLogRepository;
    private final ObjectMapper objectMapper;

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void logEvent(Long userId, String action, String entityName, String entityId, String oldValues, String newValues, String ipAddress) {
        try {
            AuditLog auditLog = new AuditLog();
            auditLog.setUserId(userId);
            auditLog.setAction(action);
            auditLog.setEntityName(entityName);
            auditLog.setEntityId(entityId);
            auditLog.setOldValues(ensureJson(oldValues));
            auditLog.setNewValues(ensureJson(newValues));
            auditLog.setIpAddress(ipAddress);
            auditLogRepository.save(auditLog);
        } catch (Exception e) {
            log.error("Failed to persist audit log for action: {} on entity: {}. Error: {}", action, entityName, e.getMessage());
        }
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void logSecurityEvent(Long userId, String action, String username, String ipAddress) {
        logEvent(userId, action, "USER_SECURITY", username, null, null, ipAddress);
    }

    private String ensureJson(String value) {
        if (value == null || value.trim().isEmpty()) {
            return null;
        }
        String trimmed = value.trim();
        if ((trimmed.startsWith("{") && trimmed.endsWith("}")) || (trimmed.startsWith("[") && trimmed.endsWith("]"))) {
            try {
                objectMapper.readTree(trimmed);
                return trimmed;
            } catch (Exception ignored) {
                // Fall through to serialize as JSON object
            }
        }
        try {
            return objectMapper.writeValueAsString(Map.of("detail", trimmed));
        } catch (Exception e) {
            return null;
        }
    }
}
