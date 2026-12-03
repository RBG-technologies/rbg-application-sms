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
public class ExamAnalyticsResponse {
    private ExamKpiDto summary;
    @Builder.Default
    private List<ExamPerformanceItemDto> examPerformance = new ArrayList<>();
    @Builder.Default
    private List<LowExamStudentDto> lowPerformanceStudents = new ArrayList<>();
    private Double passingThreshold;
}
