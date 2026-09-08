package com.rbg.institute.controller;

import com.rbg.institute.dto.ApiResponse;
import com.rbg.institute.dto.jobguarantee.EnrollStudentsRequest;
import com.rbg.institute.dto.jobguarantee.JobGuaranteeCandidateDto;
import com.rbg.institute.dto.jobguarantee.JobGuaranteeEnrollmentDto;
import com.rbg.institute.dto.jobguarantee.UpdateEnrollmentStatusRequest;
import com.rbg.institute.enums.JobGuaranteeStatus;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.JobGuaranteeService;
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
@RequestMapping("/api/job-guarantee")
@RequiredArgsConstructor
public class JobGuaranteeController {

    private final JobGuaranteeService jobGuaranteeService;

    @GetMapping("/candidates")
    @PreAuthorize("hasAuthority('JOB_GUARANTEE_VIEW')")
    public ResponseEntity<ApiResponse<List<JobGuaranteeCandidateDto>>> searchCandidates(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) Long batchId
    ) {
        List<JobGuaranteeCandidateDto> candidates = jobGuaranteeService.searchCandidates(search, courseId, batchId);
        return ResponseEntity.ok(ApiResponse.success(candidates));
    }

    @GetMapping("/students")
    @PreAuthorize("hasAuthority('JOB_GUARANTEE_VIEW')")
    public ResponseEntity<ApiResponse<List<JobGuaranteeEnrollmentDto>>> getActiveEnrollments(
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) Long batchId,
            @RequestParam(required = false) String search
    ) {
        List<JobGuaranteeEnrollmentDto> list = jobGuaranteeService.getActiveEnrollments(courseId, batchId, search);
        return ResponseEntity.ok(ApiResponse.success(list));
    }

    @GetMapping("/enrollments")
    @PreAuthorize("hasAuthority('JOB_GUARANTEE_VIEW')")
    public ResponseEntity<ApiResponse<Page<JobGuaranteeEnrollmentDto>>> getEnrollments(
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) Long batchId,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) JobGuaranteeStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "id") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir
    ) {
        Sort sort = sortDir.equalsIgnoreCase("desc") ? Sort.by(sortBy).descending() : Sort.by(sortBy).ascending();
        Page<JobGuaranteeEnrollmentDto> result = jobGuaranteeService.searchEnrollments(
                courseId, batchId, search, status, PageRequest.of(page, size, sort)
        );
        return ResponseEntity.ok(ApiResponse.success(result));
    }

    @PostMapping("/enrollments")
    @PreAuthorize("hasAuthority('JOB_GUARANTEE_ENROLL')")
    public ResponseEntity<ApiResponse<List<JobGuaranteeEnrollmentDto>>> enrollStudents(
            @Valid @RequestBody EnrollStudentsRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        List<JobGuaranteeEnrollmentDto> enrolled = jobGuaranteeService.enrollStudents(request, userDetails.getId());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Students enrolled in Job Guarantee successfully", enrolled));
    }

    @PutMapping("/enrollments/{id}/status")
    @PreAuthorize("hasAuthority('JOB_GUARANTEE_UPDATE')")
    public ResponseEntity<ApiResponse<JobGuaranteeEnrollmentDto>> updateEnrollmentStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateEnrollmentStatusRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        JobGuaranteeEnrollmentDto updated = jobGuaranteeService.updateEnrollmentStatus(id, request, userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success("Enrollment status updated successfully", updated));
    }

    @GetMapping("/student/{studentId}")
    @PreAuthorize("hasAuthority('JOB_GUARANTEE_VIEW')")
    public ResponseEntity<ApiResponse<List<JobGuaranteeEnrollmentDto>>> getStudentEnrollments(
            @PathVariable Long studentId
    ) {
        List<JobGuaranteeEnrollmentDto> list = jobGuaranteeService.getStudentEnrollments(studentId);
        return ResponseEntity.ok(ApiResponse.success(list));
    }
}
