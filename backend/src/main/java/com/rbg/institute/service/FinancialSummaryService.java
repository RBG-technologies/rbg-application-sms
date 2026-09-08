package com.rbg.institute.service;

import com.rbg.institute.dto.fee.BatchFinancialSummaryDto;
import com.rbg.institute.dto.fee.CourseFinancialSummaryDto;
import com.rbg.institute.dto.fee.JobGuaranteeFinancialSummaryDto;
import com.rbg.institute.dto.fee.SystemFeeDashboardDto;

public interface FinancialSummaryService {

    BatchFinancialSummaryDto getBatchFinancialSummary(Long batchId);

    CourseFinancialSummaryDto getCourseFinancialSummary(Long courseId);

    JobGuaranteeFinancialSummaryDto getJobGuaranteeFinancialSummary();

    SystemFeeDashboardDto getSystemFeeDashboard();
}
