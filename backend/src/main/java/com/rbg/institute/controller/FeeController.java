package com.rbg.institute.controller;

import com.rbg.institute.dto.ApiResponse;
import com.rbg.institute.dto.fee.*;
import com.rbg.institute.enums.FeeStatus;
import com.rbg.institute.enums.FeeType;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.FeeService;
import com.rbg.institute.service.FinancialSummaryService;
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

@RestController
@RequestMapping("/api/fees")
@RequiredArgsConstructor
public class FeeController {

    private final FeeService feeService;
    private final FinancialSummaryService financialSummaryService;

    @PostMapping
    @PreAuthorize("hasAuthority('FEE_CREATE')")
    public ResponseEntity<ApiResponse<StudentFeeDto>> createFee(
            @Valid @RequestBody CreateStudentFeeRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Long userId = userDetails != null ? userDetails.getId() : null;
        StudentFeeDto fee = feeService.createFee(request, userId);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Fee assigned successfully", fee));
    }

    @PostMapping("/batch-assign")
    @PreAuthorize("hasAuthority('FEE_CREATE')")
    public ResponseEntity<ApiResponse<Integer>> assignBatchFee(
            @Valid @RequestBody BatchAssignFeeRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Long userId = userDetails != null ? userDetails.getId() : null;
        int count = feeService.assignBatchFee(request, userId);
        return ResponseEntity.ok(ApiResponse.success("Fee assigned to " + count + " batch students successfully", count));
    }

    @GetMapping
    @PreAuthorize("hasAuthority('FEE_VIEW')")
    public ResponseEntity<ApiResponse<Page<StudentFeeSummaryDto>>> searchFees(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) Long batchId,
            @RequestParam(required = false) FeeType feeType,
            @RequestParam(required = false) FeeStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "id") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir
    ) {
        Sort sort = sortDir.equalsIgnoreCase("desc") ? Sort.by(sortBy).descending() : Sort.by(sortBy).ascending();
        Page<StudentFeeSummaryDto> fees = feeService.searchFees(search, courseId, batchId, feeType, status, PageRequest.of(page, size, sort));
        return ResponseEntity.ok(ApiResponse.success(fees));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('FEE_VIEW')")
    public ResponseEntity<ApiResponse<StudentFeeDto>> getFeeById(@PathVariable Long id) {
        StudentFeeDto fee = feeService.getFeeById(id);
        return ResponseEntity.ok(ApiResponse.success(fee));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('FEE_UPDATE')")
    public ResponseEntity<ApiResponse<StudentFeeDto>> updateFee(
            @PathVariable Long id,
            @Valid @RequestBody UpdateStudentFeeRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Long userId = userDetails != null ? userDetails.getId() : null;
        StudentFeeDto fee = feeService.updateFee(id, request, userId);
        return ResponseEntity.ok(ApiResponse.success("Fee updated successfully", fee));
    }

    @PostMapping("/{id}/cancel")
    @PreAuthorize("hasAuthority('FEE_DELETE')")
    public ResponseEntity<ApiResponse<StudentFeeDto>> cancelFee(
            @PathVariable Long id,
            @RequestParam(defaultValue = "Cancelled by authorized admin") String reason,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Long userId = userDetails != null ? userDetails.getId() : null;
        StudentFeeDto fee = feeService.cancelFee(id, reason, userId);
        return ResponseEntity.ok(ApiResponse.success("Fee cancelled successfully", fee));
    }

    @GetMapping("/student/{studentId}")
    @PreAuthorize("hasAuthority('FEE_VIEW')")
    public ResponseEntity<ApiResponse<StudentFeeProfileDto>> getStudentFeeProfile(@PathVariable Long studentId) {
        StudentFeeProfileDto profile = feeService.getStudentFeeProfile(studentId);
        return ResponseEntity.ok(ApiResponse.success(profile));
    }

    @GetMapping("/batch/{batchId}/summary")
    @PreAuthorize("hasAuthority('FEE_VIEW')")
    public ResponseEntity<ApiResponse<BatchFinancialSummaryDto>> getBatchFinancialSummary(@PathVariable Long batchId) {
        BatchFinancialSummaryDto summary = financialSummaryService.getBatchFinancialSummary(batchId);
        return ResponseEntity.ok(ApiResponse.success(summary));
    }

    @GetMapping("/course/{courseId}/summary")
    @PreAuthorize("hasAuthority('FEE_VIEW')")
    public ResponseEntity<ApiResponse<CourseFinancialSummaryDto>> getCourseFinancialSummary(@PathVariable Long courseId) {
        CourseFinancialSummaryDto summary = financialSummaryService.getCourseFinancialSummary(courseId);
        return ResponseEntity.ok(ApiResponse.success(summary));
    }

    @GetMapping("/job-guarantee/summary")
    @PreAuthorize("hasAuthority('FEE_VIEW')")
    public ResponseEntity<ApiResponse<JobGuaranteeFinancialSummaryDto>> getJobGuaranteeFinancialSummary() {
        JobGuaranteeFinancialSummaryDto summary = financialSummaryService.getJobGuaranteeFinancialSummary();
        return ResponseEntity.ok(ApiResponse.success(summary));
    }

    @GetMapping("/dashboard")
    @PreAuthorize("hasAuthority('FEE_VIEW')")
    public ResponseEntity<ApiResponse<SystemFeeDashboardDto>> getSystemFeeDashboard() {
        SystemFeeDashboardDto dashboard = financialSummaryService.getSystemFeeDashboard();
        return ResponseEntity.ok(ApiResponse.success(dashboard));
    }
}
