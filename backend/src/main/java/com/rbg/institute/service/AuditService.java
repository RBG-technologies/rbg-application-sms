package com.rbg.institute.service;

import com.rbg.institute.entity.AuditLog;
import com.rbg.institute.repository.AuditLogRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuditService {

    private static final Logger log = LoggerFactory.getLogger(AuditService.class);
    private final AuditLogRepository auditLogRepository;

    @Transactional
    public void logEvent(Long userId, String action, String entityName, String entityId, String oldValues, String newValues, String ipAddress) {
        try {
            AuditLog auditLog = new AuditLog();
            auditLog.setUserId(userId);
            auditLog.setAction(action);
            auditLog.setEntityName(entityName);
            auditLog.setEntityId(entityId);
            auditLog.setOldValues(oldValues);
            auditLog.setNewValues(newValues);
            auditLog.setIpAddress(ipAddress);
            auditLogRepository.save(auditLog);
        } catch (Exception e) {
            log.error("Failed to persist audit log for action: {} on entity: {}. Error: {}", action, entityName, e.getMessage());
        }
    }

    @Transactional
    public void logSecurityEvent(Long userId, String action, String username, String ipAddress) {
        logEvent(userId, action, "USER_SECURITY", username, null, null, ipAddress);
    }
}
