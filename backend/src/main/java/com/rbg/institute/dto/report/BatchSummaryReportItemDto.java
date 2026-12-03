package com.rbg.institute.dto.report;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BatchSummaryReportItemDto {
    private Long batchId;
    private Integer batchNumber;
    private String batchName;
    private String courseName;
    private String batchStatus;
    private LocalDate startDate;
    private LocalDate endDate;
    private long totalStudents;
    private long activeStudents;
    private long completedStudents;
    private long droppedStudents;
    private long jobGuaranteeStudents;
}
