package com.rbg.institute.dto.dashboard;

import com.rbg.institute.enums.BatchStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BatchSummaryItemDto {
    private Long batchId;
    private Integer batchNumber;
    private String batchName;
    private String courseName;
    private long studentCount;
    private BatchStatus status;
}
