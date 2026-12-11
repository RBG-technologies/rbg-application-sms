package com.rbg.institute.controller;

import com.rbg.institute.dto.ApiResponse;
import com.rbg.institute.dto.studentportal.*;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.StudentPortalService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/student/portal")
@RequiredArgsConstructor
public class StudentPortalController {

    private final StudentPortalService portalService;

    @GetMapping("/overview")
    @PreAuthorize("hasAnyAuthority('STUDENT_PORTAL_VIEW', 'ROLE_STUDENT', 'ROLE_SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<StudentDashboardOverviewDto>> getOverview(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam(required = false) Long studentId
    ) {
        return ResponseEntity.ok(ApiResponse.success(portalService.getStudentDashboardOverview(userDetails, studentId)));
    }

    @GetMapping("/classes")
    @PreAuthorize("hasAnyAuthority('STUDENT_PORTAL_VIEW', 'ROLE_STUDENT', 'ROLE_SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<List<ClassSessionDto>>> getUpcomingClasses(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam(required = false) Long studentId
    ) {
        return ResponseEntity.ok(ApiResponse.success(portalService.getUpcomingClassesForStudent(userDetails, studentId)));
    }

    @GetMapping("/assignments")
    @PreAuthorize("hasAnyAuthority('ASSIGNMENT_VIEW', 'STUDENT_PORTAL_VIEW', 'ROLE_STUDENT', 'ROLE_SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<List<AssignmentPortalDto>>> getMyAssignments(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam(required = false) Long studentId
    ) {
        return ResponseEntity.ok(ApiResponse.success(portalService.getAssignmentsForStudent(userDetails, studentId)));
    }

    @PostMapping("/assignments/{id}/submit")
    @PreAuthorize("hasAnyAuthority('ASSIGNMENT_SUBMIT', 'ROLE_STUDENT')")
    public ResponseEntity<ApiResponse<AssignmentPortalDto>> submitAssignment(
            @PathVariable Long id,
            @RequestBody SubmitAssignmentRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        return ResponseEntity.ok(ApiResponse.success("Assignment submitted successfully.",
                portalService.submitAssignment(id, request, userDetails)));
    }

    @GetMapping("/support")
    @PreAuthorize("hasAnyAuthority('STUDENT_SUPPORT_CREATE', 'STUDENT_PORTAL_VIEW', 'ROLE_STUDENT', 'ROLE_SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<List<SupportTicketDto>>> getMyTickets(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam(required = false) Long studentId
    ) {
        return ResponseEntity.ok(ApiResponse.success(portalService.getMySupportTickets(userDetails, studentId)));
    }

    @PostMapping("/support")
    @PreAuthorize("hasAnyAuthority('STUDENT_SUPPORT_CREATE', 'ROLE_STUDENT')")
    public ResponseEntity<ApiResponse<SupportTicketDto>> createTicket(
            @Valid @RequestBody CreateSupportTicketRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Support request submitted.", portalService.createSupportTicket(request, userDetails)));
    }

    @PostMapping("/support/{ticketId}/reply")
    @PreAuthorize("hasAnyAuthority('STUDENT_SUPPORT_CREATE', 'ROLE_STUDENT')")
    public ResponseEntity<ApiResponse<SupportTicketDto>> replyToMyTicket(
            @PathVariable Long ticketId,
            @Valid @RequestBody ReplySupportTicketRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        return ResponseEntity.ok(ApiResponse.success("Reply added.",
                portalService.replyAsStudent(ticketId, request, userDetails)));
    }
}

