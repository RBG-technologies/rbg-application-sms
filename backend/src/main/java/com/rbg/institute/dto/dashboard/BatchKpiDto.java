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
public class BatchKpiDto {
    private long totalBatches;
    private long activeBatches;
    private long plannedBatches;
    private long completedBatches;
    private long cancelledBatches;
    @Builder.Default
    private List<BatchSummaryItemDto> batchList = new ArrayList<>();
}
