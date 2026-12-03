package com.rbg.institute.dto.certificate;

import com.rbg.institute.enums.CertificateStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CertificateDto {
    private Long id;
    private Long studentId;
    private String studentName;
    private String studentCode;
    private Long courseId;
    private String courseName;
    private Long batchId;
    private Integer batchNumber;
    private String batchName;
    private String certificateNumber;
    private LocalDate issueDate;
    private CertificateStatus status;
    private Boolean isOverride;
    private String overrideReason;
    private Long issuedById;
    private String issuedByName;
    private LocalDateTime createdAt;
    private String instituteName;
}
