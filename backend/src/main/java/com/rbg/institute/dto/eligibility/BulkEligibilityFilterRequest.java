package com.rbg.institute.dto.eligibility;

import com.rbg.institute.enums.EligibilityContext;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BulkEligibilityFilterRequest {
    private Long courseId;
    private Long batchId;
    private String studentStatus;
    
    @Builder.Default
    private EligibilityContext context = EligibilityContext.GENERAL;

    private Boolean eligible;
    private String search;

    @Builder.Default
    private Integer page = 0;

    @Builder.Default
    private Integer size = 25;

    private String sortBy;
    private String sortDir;
}
