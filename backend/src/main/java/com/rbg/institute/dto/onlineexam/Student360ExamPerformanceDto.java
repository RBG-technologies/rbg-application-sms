package com.rbg.institute.dto.onlineexam;

import com.rbg.institute.enums.AttemptResult;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Student360ExamPerformanceDto {
    private Long studentId;
    private String studentCode;
    private String studentName;
    private BigDecimal averagePercentage;
    private Integer totalExams;
    private Integer passedExams;
    private Integer failedExams;
    @Builder.Default
    private List<Student360ExamRecordDto> records = new ArrayList<>();

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Student360ExamRecordDto {
        private Long examId;
        private String examName;
        private String subject;
        private LocalDate examDate;
        private BigDecimal maxMarks;
        private BigDecimal marksObtained;
        private BigDecimal percentage;
        private AttemptResult result;
        private Boolean isPublished;
    }
}
