package com.rbg.institute.dto.report;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class JobGuaranteeReportItemDto {
    private Long studentId;
    private String studentCode;
    private String studentName;
    private String phone;
    private String email;
    private String mainCourseName;
    private Integer mainBatchNumber;
    private String jobGuaranteeStatus;
    private LocalDate enrollmentDate;
    private LocalDate startDate;
}
