package com.rbg.institute.controller;

import com.rbg.institute.dto.ApiResponse;
import com.rbg.institute.dto.report.ReportFilterRequest;
import com.rbg.institute.dto.report.ReportPageResponse;
import com.rbg.institute.dto.report.ReportType;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.ReportService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;

    @GetMapping("/{reportType}")
    @PreAuthorize("hasAuthority('REPORT_VIEW')")
    public ResponseEntity<ApiResponse<ReportPageResponse<?>>> getReport(
            @PathVariable ReportType reportType,
            @ModelAttribute ReportFilterRequest filter,
            @AuthenticationPrincipal CustomUserDetails userDetails) {

        log.info("Fetching report: {} by user: {}", reportType, userDetails != null ? userDetails.getUsername() : "anonymous");
        ReportPageResponse<?> response = reportService.generateReport(reportType, filter, userDetails);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/{reportType}/export")
    @PreAuthorize("hasAuthority('REPORT_EXPORT')")
    public ResponseEntity<byte[]> exportReportToExcel(
            @PathVariable ReportType reportType,
            @ModelAttribute ReportFilterRequest filter,
            @AuthenticationPrincipal CustomUserDetails userDetails) {

        log.info("Exporting report to Excel: {} by user: {}", reportType, userDetails != null ? userDetails.getUsername() : "anonymous");
        byte[] excelBytes = reportService.exportReportToExcel(reportType, filter, userDetails);
        String filename = reportService.getExcelFilename(reportType);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .header(HttpHeaders.CONTENT_TYPE, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
                .header(HttpHeaders.CACHE_CONTROL, "no-cache, no-store, must-revalidate")
                .body(excelBytes);
    }
}
