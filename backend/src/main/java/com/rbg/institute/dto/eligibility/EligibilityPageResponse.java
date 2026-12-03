package com.rbg.institute.dto.eligibility;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EligibilityPageResponse {
    @Builder.Default
    private List<StudentEligibilityDto> content = new ArrayList<>();
    private EligibilitySummaryDto summary;
    private int page;
    private int size;
    private long totalElements;
    private int totalPages;
    private Map<String, String> appliedFilters;
}
