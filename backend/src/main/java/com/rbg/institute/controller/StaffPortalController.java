package com.rbg.institute.controller;

import com.rbg.institute.dto.ApiResponse;
import com.rbg.institute.dto.studentportal.*;
import com.rbg.institute.enums.SupportTicketStatus;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.StudentPortalService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/staff/portal")
@RequiredArgsConstructor
public class StaffPortalController {

    private final StudentPortalService portalService;

    // Class Sessions
    @GetMapping("/classes")
    @PreAuthorize("hasAnyAuthority('CLASS_SESSION_MANAGE', 'ROLE_SUPER_ADMIN', 'ROLE_ADMIN', 'ROLE_TRAINER')")
    public ResponseEntity<ApiResponse<List<ClassSessionDto>>> listClasses(
            @RequestParam(required = false) Long batchId
    ) {
        return ResponseEntity.ok(ApiResponse.success(portalService.getClassSessionsForStaff(batchId)));
    }

    @PostMapping("/classes")
    @PreAuthorize("hasAnyAuthority('CLASS_SESSION_MANAGE', 'ROLE_SUPER_ADMIN', 'ROLE_ADMIN', 'ROLE_TRAINER')")
    public ResponseEntity<ApiResponse<ClassSessionDto>> createClassSession(
            @Valid @RequestBody CreateClassSessionRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Class session scheduled.", portalService.createClassSession(request, userDetails)));
    }

    @DeleteMapping("/classes/{sessionId}")
    @PreAuthorize("hasAnyAuthority('CLASS_SESSION_MANAGE', 'ROLE_SUPER_ADMIN', 'ROLE_ADMIN', 'ROLE_TRAINER')")
    public ResponseEntity<ApiResponse<Void>> cancelClassSession(
            @PathVariable Long sessionId,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        portalService.cancelClassSession(sessionId, userDetails);
        return ResponseEntity.ok(ApiResponse.success("Class session cancelled.", null));
    }

    // Assignments
    @GetMapping("/assignments")
    @PreAuthorize("hasAnyAuthority('ASSIGNMENT_CREATE', 'ASSIGNMENT_UPDATE', 'ROLE_SUPER_ADMIN', 'ROLE_ADMIN', 'ROLE_TRAINER')")
    public ResponseEntity<ApiResponse<List<AssignmentPortalDto>>> listAssignments(
            @RequestParam(required = false) Long batchId
    ) {
        return ResponseEntity.ok(ApiResponse.success(portalService.getAssignmentsForStaff(batchId)));
    }

    @PostMapping("/assignments")
    @PreAuthorize("hasAnyAuthority('ASSIGNMENT_CREATE', 'ROLE_SUPER_ADMIN', 'ROLE_ADMIN', 'ROLE_TRAINER')")
    public ResponseEntity<ApiResponse<AssignmentPortalDto>> createAssignment(
            @Valid @RequestBody CreateAssignmentRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Assignment created.", portalService.createAssignment(request, userDetails)));
    }

    @GetMapping("/assignments/{assignmentId}/submissions")
    @PreAuthorize("hasAnyAuthority('ASSIGNMENT_VIEW', 'ROLE_SUPER_ADMIN', 'ROLE_ADMIN', 'ROLE_TRAINER')")
    public ResponseEntity<ApiResponse<List<GradeAssignmentRequest.SubmissionRowDto>>> getSubmissions(
            @PathVariable Long assignmentId
    ) {
        return ResponseEntity.ok(ApiResponse.success(portalService.getAssignmentSubmissions(assignmentId)));
    }

    @PostMapping("/assignments/submissions/{submissionId}/grade")
    @PreAuthorize("hasAnyAuthority('ASSIGNMENT_UPDATE', 'ROLE_SUPER_ADMIN', 'ROLE_ADMIN', 'ROLE_TRAINER')")
    public ResponseEntity<ApiResponse<GradeAssignmentRequest.SubmissionRowDto>> gradeSubmission(
            @PathVariable Long submissionId,
            @Valid @RequestBody GradeAssignmentRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        return ResponseEntity.ok(ApiResponse.success("Submission graded.",
                portalService.gradeSubmission(submissionId, request, userDetails)));
    }

    // Student Support Desk
    @GetMapping("/support")
    @PreAuthorize("hasAnyAuthority('SUPPORT_MANAGE', 'ROLE_SUPER_ADMIN', 'ROLE_ADMIN', 'ROLE_TRAINER')")
    public ResponseEntity<ApiResponse<Page<SupportTicketDto>>> listSupportTickets(
            @RequestParam(required = false) SupportTicketStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                portalService.getAllTicketsForStaff(status, PageRequest.of(page, size))
        ));
    }

    @PostMapping("/support/{ticketId}/reply")
    @PreAuthorize("hasAnyAuthority('SUPPORT_MANAGE', 'ROLE_SUPER_ADMIN', 'ROLE_ADMIN', 'ROLE_TRAINER')")
    public ResponseEntity<ApiResponse<SupportTicketDto>> replyToTicket(
            @PathVariable Long ticketId,
            @Valid @RequestBody ReplySupportTicketRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        return ResponseEntity.ok(ApiResponse.success("Support response sent.",
                portalService.replyAsStaff(ticketId, request, userDetails)));
    }
}

