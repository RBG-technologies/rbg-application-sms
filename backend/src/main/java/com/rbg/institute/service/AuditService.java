package com.rbg.institute.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.rbg.institute.dto.audit.AuditLogDto;
import com.rbg.institute.dto.audit.AuditLogFilterRequest;
import com.rbg.institute.entity.AuditLog;
import com.rbg.institute.entity.User;
import com.rbg.institute.exception.ResourceNotFoundException;
import com.rbg.institute.repository.AuditLogRepository;
import com.rbg.institute.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AuditService {

    private static final Logger log = LoggerFactory.getLogger(AuditService.class);
    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;

    @Transactional
    public void logEvent(Long userId, String action, String entityName, String entityId, String oldValues, String newValues, String ipAddress) {
        logEvent(userId, action, entityName, entityId, null, oldValues, newValues, ipAddress, null, "SUCCESS");
    }

    @Transactional
    public void logEvent(Long userId, String action, String entityName, String entityId, String description,
                         String oldValues, String newValues, String ipAddress, String userAgent, String status) {
        try {
            AuditLog auditLog = new AuditLog();
            auditLog.setUserId(userId);
            auditLog.setAction(action != null ? action.trim().toUpperCase() : "UNKNOWN_ACTION");
            auditLog.setEntityName(entityName != null ? entityName.trim() : "SYSTEM");
            auditLog.setEntityId(entityId);
            auditLog.setDescription(description);
            auditLog.setOldValues(ensureJson(oldValues));
            auditLog.setNewValues(ensureJson(newValues));
            auditLog.setIpAddress(ipAddress);
            auditLog.setUserAgent(userAgent);
            auditLog.setStatus(status != null ? status.trim().toUpperCase() : "SUCCESS");
            auditLogRepository.save(auditLog);
        } catch (Exception e) {
            log.error("Failed to persist audit log for action: {} on entity: {}. Error: {}", action, entityName, e.getMessage());
        }
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void logSecurityEvent(Long userId, String action, String username, String ipAddress) {
        logEvent(userId, action, "USER_SECURITY", username, "Security event for user: " + username,
                null, null, ipAddress, null, "SUCCESS");
    }

    @Transactional(readOnly = true)
    public Page<AuditLogDto> getAuditLogs(AuditLogFilterRequest filter) {
        AuditLogFilterRequest req = filter != null ? filter : new AuditLogFilterRequest();

        int page = req.getPage() != null && req.getPage() >= 0 ? req.getPage() : 0;
        int size = req.getSize() != null && req.getSize() > 0 ? req.getSize() : 25;

        Sort.Direction direction = "asc".equalsIgnoreCase(req.getSortDir()) ? Sort.Direction.ASC : Sort.Direction.DESC;
        String sortBy = (req.getSortBy() != null && !req.getSortBy().isBlank()) ? req.getSortBy() : "createdAt";

        Pageable pageable = PageRequest.of(page, size, Sort.by(direction, sortBy));

        LocalDateTime fromDateTime = req.getFromDate() != null
                ? req.getFromDate().atStartOfDay()
                : LocalDateTime.of(1970, 1, 1, 0, 0);
        LocalDateTime toDateTime = req.getToDate() != null
                ? req.getToDate().atTime(LocalTime.MAX)
                : LocalDateTime.of(2999, 12, 31, 23, 59, 59);

        String search = (req.getSearch() != null && !req.getSearch().trim().isEmpty()) ? req.getSearch().trim() : null;
        String action = (req.getAction() != null && !req.getAction().trim().isEmpty()) ? req.getAction().trim() : null;
        String entityName = (req.getEntityName() != null && !req.getEntityName().trim().isEmpty()) ? req.getEntityName().trim() : null;
        String status = (req.getStatus() != null && !req.getStatus().trim().isEmpty()) ? req.getStatus().trim() : null;

        Page<AuditLog> auditPage = auditLogRepository.searchAuditLogs(
                req.getUserId(),
                action,
                entityName,
                status,
                search,
                fromDateTime,
                toDateTime,
                pageable
        );

        return auditPage.map(this::mapToDto);
    }

    @Transactional(readOnly = true)
    public AuditLogDto getAuditLogById(Long id) {
        AuditLog auditLog = auditLogRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Audit log not found with id: " + id));
        return mapToDto(auditLog);
    }

    @Transactional(readOnly = true)
    public List<String> getDistinctActions() {
        return auditLogRepository.findDistinctActions();
    }

    @Transactional(readOnly = true)
    public List<String> getDistinctEntityNames() {
        return auditLogRepository.findDistinctEntityNames();
    }

    private AuditLogDto mapToDto(AuditLog audit) {
        String username = "System";
        String userFullName = "System Process";

        if (audit.getUser() != null) {
            username = audit.getUser().getUsername();
            userFullName = audit.getUser().getFullName();
        } else if (audit.getUserId() != null) {
            User u = userRepository.findById(audit.getUserId()).orElse(null);
            if (u != null) {
                username = u.getUsername();
                userFullName = u.getFullName();
            }
        }

        return AuditLogDto.builder()
                .id(audit.getId())
                .userId(audit.getUserId())
                .username(username)
                .userFullName(userFullName)
                .action(audit.getAction())
                .entityName(audit.getEntityName())
                .entityId(audit.getEntityId())
                .description(audit.getDescription())
                .oldValues(audit.getOldValues())
                .newValues(audit.getNewValues())
                .ipAddress(audit.getIpAddress())
                .userAgent(audit.getUserAgent())
                .status(audit.getStatus() != null ? audit.getStatus() : "SUCCESS")
                .createdAt(audit.getCreatedAt())
                .build();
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
            }
        }
        try {
            return objectMapper.writeValueAsString(Map.of("detail", trimmed));
        } catch (Exception e) {
            return null;
        }
    }
}
