package com.rbg.institute.dto.report;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CourseSummaryReportItemDto {
    private Long courseId;
    private String courseName;
    private Boolean active;
    private long totalBatches;
    private long activeBatches;
    private long totalStudents;
    private long activeStudents;
    private long completedStudents;
    private long jobGuaranteeStudents;
}
