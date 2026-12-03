package com.rbg.institute.controller;

import com.rbg.institute.dto.ApiResponse;
import com.rbg.institute.dto.certificate.CertificateDto;
import com.rbg.institute.dto.certificate.CertificateEligibilityCheckDto;
import com.rbg.institute.dto.certificate.CertificateGenerateRequest;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.CertificateService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class CertificateController {

    private final CertificateService certificateService;

    @GetMapping("/students/{studentId}/certificate/eligibility")
    @PreAuthorize("hasAnyAuthority('CERTIFICATE_VIEW', 'ROLE_ADMIN', 'ROLE_SUPER_ADMIN', 'ROLE_COUNSELLOR', 'ROLE_TRAINER', 'ROLE_STUDENT')")
    public ResponseEntity<ApiResponse<CertificateEligibilityCheckDto>> checkCertificateEligibility(@PathVariable Long studentId) {
        CertificateEligibilityCheckDto check = certificateService.checkCertificateEligibility(studentId);
        return ResponseEntity.ok(ApiResponse.success(check));
    }

    @PostMapping("/students/{studentId}/certificate/generate")
    @PreAuthorize("hasAnyAuthority('CERTIFICATE_GENERATE', 'ROLE_ADMIN', 'ROLE_SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<CertificateDto>> generateCertificate(
            @PathVariable Long studentId,
            @RequestBody(required = false) CertificateGenerateRequest request,
            @AuthenticationPrincipal CustomUserDetails currentUser) {

        CertificateDto cert = certificateService.generateCertificate(studentId, request, currentUser);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Certificate generated successfully.", cert));
    }

    @GetMapping("/students/{studentId}/certificates")
    @PreAuthorize("hasAnyAuthority('CERTIFICATE_VIEW', 'ROLE_ADMIN', 'ROLE_SUPER_ADMIN', 'ROLE_COUNSELLOR', 'ROLE_TRAINER', 'ROLE_STUDENT')")
    public ResponseEntity<ApiResponse<List<CertificateDto>>> getStudentCertificates(@PathVariable Long studentId) {
        List<CertificateDto> list = certificateService.getCertificatesByStudentId(studentId);
        return ResponseEntity.ok(ApiResponse.success(list));
    }

    @GetMapping("/certificates/{id}")
    @PreAuthorize("hasAnyAuthority('CERTIFICATE_VIEW', 'ROLE_ADMIN', 'ROLE_SUPER_ADMIN', 'ROLE_COUNSELLOR', 'ROLE_TRAINER', 'ROLE_STUDENT')")
    public ResponseEntity<ApiResponse<CertificateDto>> getCertificateById(@PathVariable Long id) {
        CertificateDto cert = certificateService.getCertificateById(id);
        return ResponseEntity.ok(ApiResponse.success(cert));
    }

    @GetMapping("/certificates/verify/{certificateNumber}")
    public ResponseEntity<ApiResponse<CertificateDto>> verifyCertificate(@PathVariable String certificateNumber) {
        CertificateDto cert = certificateService.getCertificateByNumber(certificateNumber);
        return ResponseEntity.ok(ApiResponse.success("Certificate verified.", cert));
    }

    @GetMapping("/certificates")
    @PreAuthorize("hasAnyAuthority('CERTIFICATE_VIEW', 'ROLE_ADMIN', 'ROLE_SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<Page<CertificateDto>>> getAllCertificates(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Page<CertificateDto> paged = certificateService.getAllCertificates(PageRequest.of(page, size, Sort.by("createdAt").descending()));
        return ResponseEntity.ok(ApiResponse.success(paged));
    }
}
