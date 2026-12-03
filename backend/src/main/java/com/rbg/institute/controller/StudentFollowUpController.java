package com.rbg.institute.controller;

import com.rbg.institute.dto.ApiResponse;
import com.rbg.institute.dto.followup.*;
import com.rbg.institute.enums.FollowUpStatus;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.StudentFollowUpService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class StudentFollowUpController {

    private final StudentFollowUpService followUpService;

    // --- Student Notes Endpoints ---

    @PostMapping("/students/{studentId}/notes")
    @PreAuthorize("hasAnyAuthority('FOLLOW_UP_MANAGE', 'ROLE_ADMIN', 'ROLE_SUPER_ADMIN', 'ROLE_COUNSELLOR', 'ROLE_TRAINER')")
    public ResponseEntity<ApiResponse<StudentNoteDto>> createNote(
            @PathVariable Long studentId,
            @Valid @RequestBody StudentNoteCreateRequest request,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        StudentNoteDto created = followUpService.createNote(studentId, request, currentUser);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Internal note saved successfully.", created));
    }

    @GetMapping("/students/{studentId}/notes")
    @PreAuthorize("hasAnyAuthority('FOLLOW_UP_VIEW', 'ROLE_ADMIN', 'ROLE_SUPER_ADMIN', 'ROLE_COUNSELLOR', 'ROLE_TRAINER')")
    public ResponseEntity<ApiResponse<List<StudentNoteDto>>> getNotes(
            @PathVariable Long studentId,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        List<StudentNoteDto> notes = followUpService.getStudentNotes(studentId, currentUser);
        return ResponseEntity.ok(ApiResponse.success(notes));
    }

    // --- Student Follow-up Endpoints ---

    @PostMapping("/students/{studentId}/follow-ups")
    @PreAuthorize("hasAnyAuthority('FOLLOW_UP_MANAGE', 'ROLE_ADMIN', 'ROLE_SUPER_ADMIN', 'ROLE_COUNSELLOR')")
    public ResponseEntity<ApiResponse<StudentFollowUpDto>> createFollowUp(
            @PathVariable Long studentId,
            @Valid @RequestBody StudentFollowUpCreateRequest request,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        StudentFollowUpDto created = followUpService.createFollowUp(studentId, request, currentUser);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Follow-up scheduled successfully.", created));
    }

    @GetMapping("/students/{studentId}/follow-ups")
    @PreAuthorize("hasAnyAuthority('FOLLOW_UP_VIEW', 'ROLE_ADMIN', 'ROLE_SUPER_ADMIN', 'ROLE_COUNSELLOR', 'ROLE_TRAINER')")
    public ResponseEntity<ApiResponse<List<StudentFollowUpDto>>> getStudentFollowUps(
            @PathVariable Long studentId,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        List<StudentFollowUpDto> list = followUpService.getStudentFollowUps(studentId, currentUser);
        return ResponseEntity.ok(ApiResponse.success(list));
    }

    @PutMapping("/follow-ups/{followUpId}/status")
    @PreAuthorize("hasAnyAuthority('FOLLOW_UP_MANAGE', 'ROLE_ADMIN', 'ROLE_SUPER_ADMIN', 'ROLE_COUNSELLOR')")
    public ResponseEntity<ApiResponse<StudentFollowUpDto>> updateFollowUpStatus(
            @PathVariable Long followUpId,
            @Valid @RequestBody StudentFollowUpStatusUpdateRequest request,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        StudentFollowUpDto updated = followUpService.updateFollowUpStatus(followUpId, request, currentUser);
        return ResponseEntity.ok(ApiResponse.success("Follow-up status updated.", updated));
    }

    @GetMapping("/follow-ups")
    @PreAuthorize("hasAnyAuthority('FOLLOW_UP_VIEW', 'ROLE_ADMIN', 'ROLE_SUPER_ADMIN', 'ROLE_COUNSELLOR')")
    public ResponseEntity<ApiResponse<Page<StudentFollowUpDto>>> getFollowUps(
            @RequestParam(required = false) FollowUpStatus status,
            @RequestParam(required = false) Long assignedToId,
            @RequestParam(required = false) Long studentId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size,
            @RequestParam(defaultValue = "dueDate") String sortBy,
            @RequestParam(defaultValue = "asc") String sortDir) {

        Sort sort = sortDir.equalsIgnoreCase("desc") ? Sort.by(sortBy).descending() : Sort.by(sortBy).ascending();
        Page<StudentFollowUpDto> paged = followUpService.getFollowUps(status, assignedToId, studentId, PageRequest.of(page, size, sort));
        return ResponseEntity.ok(ApiResponse.success(paged));
    }

    @GetMapping("/follow-ups/summary")
    @PreAuthorize("hasAnyAuthority('FOLLOW_UP_VIEW', 'ROLE_ADMIN', 'ROLE_SUPER_ADMIN', 'ROLE_COUNSELLOR')")
    public ResponseEntity<ApiResponse<FollowUpSummaryDto>> getFollowUpSummary() {
        FollowUpSummaryDto summary = followUpService.getFollowUpSummary();
        return ResponseEntity.ok(ApiResponse.success(summary));
    }
}
