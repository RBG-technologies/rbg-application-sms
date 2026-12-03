package com.rbg.institute.service;

import com.rbg.institute.dto.report.ReportFilterRequest;
import com.rbg.institute.dto.report.ReportPageResponse;
import com.rbg.institute.dto.report.ReportType;
import com.rbg.institute.security.CustomUserDetails;

public interface ReportService {

    <T> ReportPageResponse<T> generateReport(ReportType type, ReportFilterRequest filter, CustomUserDetails userDetails);

    byte[] exportReportToExcel(ReportType type, ReportFilterRequest filter, CustomUserDetails userDetails);

    String getExcelFilename(ReportType type);
}
