package com.rbg.institute.dto.dashboard;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class JobGuaranteeKpiDto {
    private long totalEnrolled;
    private long activeEnrolled;
    private long inactiveCompletedEnrolled;
    @Builder.Default
    private List<JobGuaranteeCourseCountDto> courseDistribution = new ArrayList<>();
}
