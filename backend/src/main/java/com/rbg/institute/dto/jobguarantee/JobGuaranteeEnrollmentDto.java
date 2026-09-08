package com.rbg.institute.dto.jobguarantee;

import com.rbg.institute.enums.JobGuaranteeStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class JobGuaranteeEnrollmentDto {
    private Long id;
    private Long studentId;
    private String studentCode;
    private String studentName;
    private String phone;
    private String email;
    private Long courseId;
    private String courseName;
    private Long batchId;
    private Integer batchNumber;
    private LocalDate enrollmentDate;
    private LocalDate startDate;
    private LocalDate endDate;
    private JobGuaranteeStatus status;
    private String remarks;
}
