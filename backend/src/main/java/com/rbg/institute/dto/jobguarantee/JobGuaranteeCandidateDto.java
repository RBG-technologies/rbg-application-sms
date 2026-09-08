package com.rbg.institute.dto.jobguarantee;

import com.rbg.institute.enums.JobGuaranteeStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class JobGuaranteeCandidateDto {
    private Long studentId;
    private String studentCode;
    private String studentName;
    private String phone;
    private String email;
    private Long courseId;
    private String courseName;
    private Long batchId;
    private Integer batchNumber;
    private boolean isAlreadyEnrolled;
    private JobGuaranteeStatus currentEnrollmentStatus;
}
