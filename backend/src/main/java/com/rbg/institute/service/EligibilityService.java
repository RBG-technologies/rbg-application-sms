package com.rbg.institute.service;

import com.rbg.institute.dto.eligibility.BulkEligibilityFilterRequest;
import com.rbg.institute.dto.eligibility.EligibilityPageResponse;
import com.rbg.institute.dto.eligibility.EligibilitySummaryDto;
import com.rbg.institute.dto.eligibility.StudentEligibilityDto;
import com.rbg.institute.enums.EligibilityContext;

public interface EligibilityService {

    StudentEligibilityDto evaluateStudent(Long studentId, EligibilityContext context);

    EligibilityPageResponse evaluateBulk(BulkEligibilityFilterRequest filter);

    EligibilitySummaryDto getEligibilitySummary(BulkEligibilityFilterRequest filter);

    byte[] exportEligibilityToExcel(BulkEligibilityFilterRequest filter);
}
