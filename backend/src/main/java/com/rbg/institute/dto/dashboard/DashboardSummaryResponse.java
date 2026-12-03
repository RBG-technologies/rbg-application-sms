package com.rbg.institute.dto.dashboard;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class DashboardSummaryResponse {
    private StudentKpiDto students;
    private CourseKpiDto courses;
    private BatchKpiDto batches;
    private AttendanceKpiDto attendance;
    private JobGuaranteeKpiDto jobGuarantee;
    private ExamKpiDto exams;
    private FeeKpiDto fees;
}
