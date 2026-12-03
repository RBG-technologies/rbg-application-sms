package com.rbg.institute.dto.report;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudentReportItemDto {
    private Long studentId;
    private String studentCode;
    private String studentName;
    private String phone;
    private String email;
    private String courseName;
    private Integer batchNumber;
    private String qualification;
    private String stream;
    private Integer passedOutYear;
    private Boolean jobGuarantee;
    private String status;
}
