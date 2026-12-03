package com.rbg.institute.controller;

import com.rbg.institute.dto.ApiResponse;
import com.rbg.institute.dto.eligibility.BulkEligibilityFilterRequest;
import com.rbg.institute.dto.eligibility.EligibilityPageResponse;
import com.rbg.institute.dto.eligibility.EligibilitySummaryDto;
import com.rbg.institute.dto.eligibility.StudentEligibilityDto;
import com.rbg.institute.enums.EligibilityContext;
import com.rbg.institute.service.EligibilityService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

@Slf4j
@RestController
@RequestMapping("/api/eligibility")
@RequiredArgsConstructor
public class EligibilityController {

    private final EligibilityService eligibilityService;

    @GetMapping("/student/{studentId}")
    @PreAuthorize("hasAuthority('ELIGIBILITY_VIEW')")
    public ResponseEntity<ApiResponse<StudentEligibilityDto>> getStudentEligibility(
            @PathVariable Long studentId,
            @RequestParam(required = false, defaultValue = "GENERAL") EligibilityContext context
    ) {
        StudentEligibilityDto result = eligibilityService.evaluateStudent(studentId, context);
        return ResponseEntity.ok(ApiResponse.success(result));
    }

    @GetMapping
    @PreAuthorize("hasAuthority('ELIGIBILITY_VIEW')")
    public ResponseEntity<ApiResponse<EligibilityPageResponse>> getBulkEligibility(
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) Long batchId,
            @RequestParam(required = false) String studentStatus,
            @RequestParam(required = false, defaultValue = "GENERAL") EligibilityContext context,
            @RequestParam(required = false) Boolean eligible,
            @RequestParam(required = false) String search,
            @RequestParam(required = false, defaultValue = "0") Integer page,
            @RequestParam(required = false, defaultValue = "25") Integer size,
            @RequestParam(required = false) String sortBy,
            @RequestParam(required = false) String sortDir
    ) {
        BulkEligibilityFilterRequest filter = BulkEligibilityFilterRequest.builder()
                .courseId(courseId)
                .batchId(batchId)
                .studentStatus(studentStatus)
                .context(context)
                .eligible(eligible)
                .search(search)
                .page(page)
                .size(size)
                .sortBy(sortBy)
                .sortDir(sortDir)
                .build();

        EligibilityPageResponse response = eligibilityService.evaluateBulk(filter);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/summary")
    @PreAuthorize("hasAuthority('ELIGIBILITY_VIEW')")
    public ResponseEntity<ApiResponse<EligibilitySummaryDto>> getEligibilitySummary(
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) Long batchId,
            @RequestParam(required = false) String studentStatus,
            @RequestParam(required = false, defaultValue = "GENERAL") EligibilityContext context,
            @RequestParam(required = false) String search
    ) {
        BulkEligibilityFilterRequest filter = BulkEligibilityFilterRequest.builder()
                .courseId(courseId)
                .batchId(batchId)
                .studentStatus(studentStatus)
                .context(context)
                .search(search)
                .build();

        EligibilitySummaryDto summary = eligibilityService.getEligibilitySummary(filter);
        return ResponseEntity.ok(ApiResponse.success(summary));
    }

    @GetMapping("/export")
    @PreAuthorize("hasAuthority('ELIGIBILITY_EXPORT')")
    public ResponseEntity<byte[]> exportEligibilityReport(
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) Long batchId,
            @RequestParam(required = false) String studentStatus,
            @RequestParam(required = false, defaultValue = "GENERAL") EligibilityContext context,
            @RequestParam(required = false) Boolean eligible,
            @RequestParam(required = false) String search
    ) {
        BulkEligibilityFilterRequest filter = BulkEligibilityFilterRequest.builder()
                .courseId(courseId)
                .batchId(batchId)
                .studentStatus(studentStatus)
                .context(context)
                .eligible(eligible)
                .search(search)
                .build();

        byte[] excelData = eligibilityService.exportEligibilityToExcel(filter);

        String filename = String.format("RBG_Eligibility_Report_%s.xlsx",
                LocalDate.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd")));

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(excelData);
    }
}
