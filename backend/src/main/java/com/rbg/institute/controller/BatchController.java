package com.rbg.institute.controller;

import com.rbg.institute.dto.ApiResponse;
import com.rbg.institute.dto.batch.Batch360Dto;
import com.rbg.institute.dto.batch.BatchDto;
import com.rbg.institute.dto.batch.BatchStatusUpdateRequest;
import com.rbg.institute.dto.batch.CreateBatchRequest;
import com.rbg.institute.dto.batch.UpdateBatchRequest;
import com.rbg.institute.enums.BatchStatus;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.BatchService;
import jakarta.servlet.http.HttpServletRequest;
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
@RequestMapping("/api/batches")
@RequiredArgsConstructor
public class BatchController {

    private final BatchService batchService;

    @GetMapping
    @PreAuthorize("hasAuthority('BATCH_VIEW')")
    public ResponseEntity<ApiResponse<Page<BatchDto>>> getBatches(
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) BatchStatus status,
            @RequestParam(required = false) Integer batchNumber,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "batchNumber") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir
    ) {
        Sort sort = sortDir.equalsIgnoreCase("desc") ? Sort.by(sortBy).descending() : Sort.by(sortBy).ascending();
        Page<BatchDto> batches = batchService.getBatches(courseId, status, batchNumber, search, PageRequest.of(page, size, sort));
        return ResponseEntity.ok(ApiResponse.success(batches));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('BATCH_VIEW')")
    public ResponseEntity<ApiResponse<BatchDto>> getBatchById(@PathVariable Long id) {
        BatchDto batch = batchService.getBatchById(id);
        return ResponseEntity.ok(ApiResponse.success(batch));
    }

    @GetMapping("/{id}/360")
    @PreAuthorize("hasAuthority('BATCH_VIEW')")
    public ResponseEntity<ApiResponse<Batch360Dto>> getBatch360(@PathVariable Long id) {
        Batch360Dto batch360 = batchService.getBatch360(id);
        return ResponseEntity.ok(ApiResponse.success(batch360));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('BATCH_CREATE')")
    public ResponseEntity<ApiResponse<BatchDto>> createBatch(
            @Valid @RequestBody CreateBatchRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            HttpServletRequest servletRequest
    ) {
        String ipAddress = servletRequest.getRemoteAddr();
        BatchDto created = batchService.createBatch(request, userDetails.getId(), ipAddress);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Batch created successfully", created));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('BATCH_UPDATE')")
    public ResponseEntity<ApiResponse<BatchDto>> updateBatch(
            @PathVariable Long id,
            @Valid @RequestBody UpdateBatchRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            HttpServletRequest servletRequest
    ) {
        String ipAddress = servletRequest.getRemoteAddr();
        BatchDto updated = batchService.updateBatch(id, request, userDetails.getId(), ipAddress);
        return ResponseEntity.ok(ApiResponse.success("Batch updated successfully", updated));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('BATCH_UPDATE')")
    public ResponseEntity<ApiResponse<BatchDto>> updateBatchStatus(
            @PathVariable Long id,
            @Valid @RequestBody BatchStatusUpdateRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            HttpServletRequest servletRequest
    ) {
        String ipAddress = servletRequest.getRemoteAddr();
        BatchDto updated = batchService.updateBatchStatus(id, request, userDetails.getId(), ipAddress);
        return ResponseEntity.ok(ApiResponse.success("Batch status updated successfully", updated));
    }
}
