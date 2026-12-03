package com.rbg.institute.service.impl;

import com.rbg.institute.dto.certificate.CertificateDto;
import com.rbg.institute.dto.certificate.CertificateEligibilityCheckDto;
import com.rbg.institute.dto.certificate.CertificateGenerateRequest;
import com.rbg.institute.dto.eligibility.StudentEligibilityDto;
import com.rbg.institute.entity.*;
import com.rbg.institute.enums.CertificateStatus;
import com.rbg.institute.enums.EligibilityContext;
import com.rbg.institute.enums.EligibilityStatus;
import com.rbg.institute.enums.NotificationPriority;
import com.rbg.institute.enums.NotificationType;
import com.rbg.institute.exception.BadRequestException;
import com.rbg.institute.exception.ResourceNotFoundException;
import com.rbg.institute.repository.CertificateRepository;
import com.rbg.institute.repository.NotificationRepository;
import com.rbg.institute.repository.StudentRepository;
import com.rbg.institute.repository.UserRepository;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.AuditService;
import com.rbg.institute.service.CertificateService;
import com.rbg.institute.service.EligibilityService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class CertificateServiceImpl implements CertificateService {

    private final CertificateRepository certificateRepository;
    private final StudentRepository studentRepository;
    private final UserRepository userRepository;
    private final EligibilityService eligibilityService;
    private final NotificationRepository notificationRepository;
    private final AuditService auditService;

    @Override
    @Transactional(readOnly = true)
    public CertificateEligibilityCheckDto checkCertificateEligibility(Long studentId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with ID: " + studentId));

        StudentEligibilityDto eligibility = eligibilityService.evaluateStudent(studentId, EligibilityContext.GENERAL);
        boolean isEligible = eligibility.getOverallStatus() == EligibilityStatus.ELIGIBLE;

        Optional<Certificate> existingCert = certificateRepository.findTopByStudentIdAndCourseIdOrderByCreatedAtDesc(
                studentId, student.getBatch().getCourse().getId());

        double attendancePct = (eligibility.getAttendance() != null && eligibility.getAttendance().getNumericActual() != null)
                ? eligibility.getAttendance().getNumericActual() : 0.0;
        double examPct = (eligibility.getExam() != null && eligibility.getExam().getNumericActual() != null)
                ? eligibility.getExam().getNumericActual() : 0.0;
        double feeBalance = (eligibility.getFees() != null && eligibility.getFees().getNumericActual() != null)
                ? eligibility.getFees().getNumericActual() : 0.0;

        return CertificateEligibilityCheckDto.builder()
                .studentId(student.getId())
                .studentCode(student.getStudentCode())
                .studentName(student.getFullName())
                .courseName(student.getBatch().getCourse().getCourseName())
                .batchNumber(student.getBatch().getBatchNumber())
                .eligible(isEligible)
                .attendancePercentage(attendancePct)
                .examAveragePercentage(examPct)
                .feeBalance(feeBalance)
                .ineligibleReasons(eligibility.getReasons())
                .hasCertificate(existingCert.isPresent())
                .existingCertificate(existingCert.map(this::mapToDto).orElse(null))
                .build();
    }

    @Override
    @Transactional
    public CertificateDto generateCertificate(Long studentId, CertificateGenerateRequest request, CustomUserDetails currentUser) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with ID: " + studentId));

        User issuer = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + currentUser.getId()));

        Course course = student.getBatch().getCourse();
        Batch batch = student.getBatch();

        // 1. Evaluate General Eligibility
        StudentEligibilityDto eligibility = eligibilityService.evaluateStudent(studentId, EligibilityContext.GENERAL);
        boolean isEligible = eligibility.getOverallStatus() == EligibilityStatus.ELIGIBLE;

        boolean isOverride = request != null && Boolean.TRUE.equals(request.getIsOverride());
        String overrideReason = (request != null) ? request.getOverrideReason() : null;

        if (!isEligible) {
            if (!isOverride) {
                String reasonsText = String.join("; ", eligibility.getReasons());
                throw new BadRequestException("Student is not eligible for Certificate generation: " + reasonsText +
                        ". Management override with reason is required.");
            }
            if (!StringUtils.hasText(overrideReason)) {
                throw new BadRequestException("Authorized override reason is mandatory when issuing a certificate to an ineligible student.");
            }
        }

        // 2. Generate Unique Certificate Number: CERT-RBG-YYYY-XXXXX
        int currentYear = LocalDate.now().getYear();
        long currentCount = certificateRepository.countByYear(currentYear);
        String certNumber;
        int attempts = 0;
        do {
            currentCount++;
            certNumber = String.format("CERT-RBG-%d-%05d", currentYear, currentCount);
            attempts++;
            if (attempts > 100) {
                throw new RuntimeException("Could not generate a unique certificate sequence.");
            }
        } while (certificateRepository.existsByCertificateNumber(certNumber));

        // 3. Create Certificate Entity
        Certificate cert = new Certificate();
        cert.setStudent(student);
        cert.setCourse(course);
        cert.setBatch(batch);
        cert.setCertificateNumber(certNumber);
        cert.setIssueDate(LocalDate.now());
        cert.setStatus(CertificateStatus.ISSUED);
        cert.setIsOverride(isOverride);
        cert.setOverrideReason(isOverride ? overrideReason.trim() : null);
        cert.setIssuedBy(issuer);

        Certificate saved = certificateRepository.save(cert);

        // 4. In-app notification to Student if account exists
        if (student.getUser() != null) {
            Notification notification = Notification.builder()
                    .recipient(student.getUser())
                    .student(student)
                    .type(NotificationType.CERTIFICATE_GENERATED)
                    .title("Course Certificate Issued!")
                    .message(String.format("Congratulations! Your Certificate of Completion for %s has been generated. Certificate No: %s",
                            course.getCourseName(), certNumber))
                    .priority(NotificationPriority.HIGH)
                    .actionUrl("/students/" + student.getId())
                    .referenceType("CERTIFICATE")
                    .referenceId(saved.getId())
                    .build();
            notificationRepository.save(notification);
        }

        // 5. Audit Log
        String auditDesc = isOverride
                ? String.format("Issued Certificate %s to student %s with OVERRIDE. Reason: %s", certNumber, student.getStudentCode(), overrideReason)
                : String.format("Issued Certificate %s to eligible student %s", certNumber, student.getStudentCode());

        auditService.logEvent(
                currentUser.getId(),
                isOverride ? "CERTIFICATE_OVERRIDE_GENERATE" : "CERTIFICATE_GENERATE",
                "Certificate",
                String.valueOf(saved.getId()),
                auditDesc,
                null,
                String.format("{\"certificateNumber\":\"%s\",\"isOverride\":%b,\"studentCode\":\"%s\"}", certNumber, isOverride, student.getStudentCode()),
                null,
                null,
                "SUCCESS"
        );

        return mapToDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<CertificateDto> getCertificatesByStudentId(Long studentId) {
        if (!studentRepository.existsById(studentId)) {
            throw new ResourceNotFoundException("Student not found with ID: " + studentId);
        }
        return certificateRepository.findByStudentIdOrderByCreatedAtDesc(studentId).stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public CertificateDto getCertificateById(Long certificateId) {
        Certificate cert = certificateRepository.findById(certificateId)
                .orElseThrow(() -> new ResourceNotFoundException("Certificate not found with ID: " + certificateId));
        return mapToDto(cert);
    }

    @Override
    @Transactional(readOnly = true)
    public CertificateDto getCertificateByNumber(String certificateNumber) {
        Certificate cert = certificateRepository.findByCertificateNumber(certificateNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Certificate not found with number: " + certificateNumber));
        return mapToDto(cert);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<CertificateDto> getAllCertificates(Pageable pageable) {
        return certificateRepository.findAll(pageable).map(this::mapToDto);
    }

    private CertificateDto mapToDto(Certificate c) {
        return CertificateDto.builder()
                .id(c.getId())
                .studentId(c.getStudent().getId())
                .studentName(c.getStudent().getFullName())
                .studentCode(c.getStudent().getStudentCode())
                .courseId(c.getCourse().getId())
                .courseName(c.getCourse().getCourseName())
                .batchId(c.getBatch().getId())
                .batchNumber(c.getBatch().getBatchNumber())
                .batchName(c.getBatch().getBatchName())
                .certificateNumber(c.getCertificateNumber())
                .issueDate(c.getIssueDate())
                .status(c.getStatus())
                .isOverride(c.getIsOverride())
                .overrideReason(c.getOverrideReason())
                .issuedById(c.getIssuedBy().getId())
                .issuedByName(c.getIssuedBy().getFullName())
                .createdAt(c.getCreatedAt())
                .instituteName("RBG Technologies / RBG Institute")
                .build();
    }
}
