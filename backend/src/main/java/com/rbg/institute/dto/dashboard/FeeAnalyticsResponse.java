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
public class FeeAnalyticsResponse {
    private FeeKpiDto summary;
    @Builder.Default
    private List<MonthlyCollectionDto> monthlyCollections = new ArrayList<>();
    @Builder.Default
    private List<OverdueFeeItemDto> overdueFees = new ArrayList<>();
}
