package com.rbg.institute.dto.dashboard;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LowExamStudentDto {
    private Long studentId;
    private String studentCode;
    private String studentName;
    private String examName;
    private BigDecimal score;
    private BigDecimal percentage;
    private String result;
    private Double passingPercentage;
}
