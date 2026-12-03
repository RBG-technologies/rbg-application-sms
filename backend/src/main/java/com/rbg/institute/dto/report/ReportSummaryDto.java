package com.rbg.institute.dto.report;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReportSummaryDto {
    private long totalRecords;
    private String primaryMetricLabel;
    private String primaryMetricValue;
    private String secondaryMetricLabel;
    private String secondaryMetricValue;
    private String tertiaryMetricLabel;
    private String tertiaryMetricValue;
    private String quaternaryMetricLabel;
    private String quaternaryMetricValue;
    private Map<String, Object> additionalMetrics;
}
