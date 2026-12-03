package com.rbg.institute.dto.certificate;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CertificateEligibilityCheckDto {
    private Long studentId;
    private String studentCode;
    private String studentName;
    private String courseName;
    private Integer batchNumber;
    private boolean eligible;
    private double attendancePercentage;
    private double examAveragePercentage;
    private double feeBalance;
    private List<String> ineligibleReasons;
    private boolean hasCertificate;
    private CertificateDto existingCertificate;
}
