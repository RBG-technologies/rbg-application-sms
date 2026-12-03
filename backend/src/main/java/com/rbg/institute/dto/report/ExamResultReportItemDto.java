package com.rbg.institute.dto.report;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExamResultReportItemDto {
    private Long attemptId;
    private Long studentId;
    private String studentCode;
    private String studentName;
    private String courseName;
    private Integer batchNumber;
    private String examTitle;
    private Double score;
    private Integer maxMarks;
    private Double percentage;
    private String result;
    private String submittedAt;
}
