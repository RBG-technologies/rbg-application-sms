package com.rbg.institute.controller;

import com.rbg.institute.dto.ApiResponse;
import com.rbg.institute.dto.audit.AuditLogDto;
import com.rbg.institute.dto.audit.AuditLogFilterRequest;
import com.rbg.institute.service.AuditService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/audit-logs")
@RequiredArgsConstructor
public class AuditLogController {

    private final AuditService auditService;

    @GetMapping
    @PreAuthorize("hasAuthority('AUDIT_LOG_VIEW')")
    public ResponseEntity<ApiResponse<Page<AuditLogDto>>> getAuditLogs(
            @ModelAttribute AuditLogFilterRequest filterRequest) {

        log.info("Querying audit logs with filter: search='{}', action='{}', entity='{}', status='{}', page={}",
                filterRequest.getSearch(), filterRequest.getAction(), filterRequest.getEntityName(), filterRequest.getStatus(), filterRequest.getPage());

        Page<AuditLogDto> auditLogs = auditService.getAuditLogs(filterRequest);
        return ResponseEntity.ok(ApiResponse.success(auditLogs));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('AUDIT_LOG_VIEW')")
    public ResponseEntity<ApiResponse<AuditLogDto>> getAuditLogById(@PathVariable Long id) {
        log.info("Fetching audit log record details for ID: {}", id);
        AuditLogDto auditLog = auditService.getAuditLogById(id);
        return ResponseEntity.ok(ApiResponse.success(auditLog));
    }

    @GetMapping("/actions")
    @PreAuthorize("hasAuthority('AUDIT_LOG_VIEW')")
    public ResponseEntity<ApiResponse<List<String>>> getDistinctActions() {
        List<String> actions = auditService.getDistinctActions();
        return ResponseEntity.ok(ApiResponse.success(actions));
    }

    @GetMapping("/entities")
    @PreAuthorize("hasAuthority('AUDIT_LOG_VIEW')")
    public ResponseEntity<ApiResponse<List<String>>> getDistinctEntities() {
        List<String> entities = auditService.getDistinctEntityNames();
        return ResponseEntity.ok(ApiResponse.success(entities));
    }
}
