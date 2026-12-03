package com.rbg.institute.service;

import com.rbg.institute.dto.certificate.CertificateDto;
import com.rbg.institute.dto.certificate.CertificateEligibilityCheckDto;
import com.rbg.institute.dto.certificate.CertificateGenerateRequest;
import com.rbg.institute.security.CustomUserDetails;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface CertificateService {
    CertificateEligibilityCheckDto checkCertificateEligibility(Long studentId);
    CertificateDto generateCertificate(Long studentId, CertificateGenerateRequest request, CustomUserDetails currentUser);
    List<CertificateDto> getCertificatesByStudentId(Long studentId);
    CertificateDto getCertificateById(Long certificateId);
    CertificateDto getCertificateByNumber(String certificateNumber);
    Page<CertificateDto> getAllCertificates(Pageable pageable);
}
