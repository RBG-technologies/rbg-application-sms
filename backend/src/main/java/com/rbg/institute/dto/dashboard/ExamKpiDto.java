package com.rbg.institute.dto.dashboard;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExamKpiDto {
    private long totalExams;
    private long publishedExams;
    private long completedExams;
    private Double averageScore;
    private long passedStudents;
    private long failedStudents;
}
