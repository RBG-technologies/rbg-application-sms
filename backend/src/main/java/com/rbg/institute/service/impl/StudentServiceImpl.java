package com.rbg.institute.service.impl;

import com.rbg.institute.dto.student.*;
import com.rbg.institute.entity.*;
import com.rbg.institute.enums.BatchStatus;
import com.rbg.institute.enums.StudentStatus;
import com.rbg.institute.exception.ConflictException;
import com.rbg.institute.exception.ResourceNotFoundException;
import com.rbg.institute.repository.*;
import com.rbg.institute.service.AuditService;
import com.rbg.institute.service.StudentCodeGenerator;
import com.rbg.institute.service.StudentService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
public class StudentServiceImpl implements StudentService {

    private final StudentRepository studentRepository;
    private final BatchRepository batchRepository;
    private final StudentCodeGenerator studentCodeGenerator;
    private final AuditService auditService;
    private final PaymentRepository paymentRepository;
    private final ExamAttemptRepository examAttemptRepository;
    private final StudentDocumentRepository studentDocumentRepository;
    private final StudentFollowUpRepository followUpRepository;
    private final CertificateRepository certificateRepository;
    private final StudentPortalAccountProvisioner portalAccountProvisioner;

    @Override
    @Transactional(readOnly = true)
    public Page<StudentDto> getStudents(
            String search,
            Long batchId,
            Long courseId,
            StudentStatus status,
            Boolean jobGuarantee,
            Integer passedOutYear,
            Pageable pageable
    ) {
        return studentRepository.searchStudents(search, batchId, courseId, status, jobGuarantee, passedOutYear, pageable)
                .map(this::mapToDto);
    }

    @Override
    @Transactional(readOnly = true)
    public StudentDto getStudentById(Long id) {
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + id));
        return mapToDto(student);
    }

    @Override
    @Transactional(readOnly = true)
    public StudentDto getStudentByCode(String studentCode) {
        Student student = studentRepository.findByStudentCode(studentCode)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with code: " + studentCode));
        return mapToDto(student);
    }

    @Override
    @Transactional
    public StudentDto createStudent(CreateStudentRequest request, Long currentUserId, String ipAddress) {
        // Enforce Unique Constraints
        String trimmedPhone = request.getPhone().trim();
        if (studentRepository.existsByPhone(trimmedPhone)) {
            throw new ConflictException("A student with phone number '" + trimmedPhone + "' already exists");
        }
        String trimmedEmail = request.getEmail().trim().toLowerCase();
        if (studentRepository.existsByEmail(trimmedEmail)) {
            throw new ConflictException("A student with email address '" + trimmedEmail + "' already exists");
        }

        Batch batch = batchRepository.findById(request.getBatchId())
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + request.getBatchId()));

        if (batch.getStatus() == BatchStatus.COMPLETED || batch.getStatus() == BatchStatus.CANCELLED) {
            throw new ConflictException("Cannot enroll student in " + batch.getStatus() + " batch");
        }

        // Generate sequential, concurrency-safe student code (e.g. RBG760001)
        String studentCode = studentCodeGenerator.generateStudentCode(batch);

        Student student = new Student();
        student.setStudentCode(studentCode);
        student.setFullName(request.getFullName().trim());
        student.setPhone(request.getPhone().trim());
        student.setEmail(request.getEmail().trim().toLowerCase());
        student.setDateOfBirth(request.getDateOfBirth());
        student.setGender(request.getGender());
        student.setAddress(request.getAddress() != null ? request.getAddress().trim() : null);
        student.setEmergencyContact(request.getEmergencyContact() != null ? request.getEmergencyContact().trim() : null);
        student.setQualification(request.getQualification() != null ? request.getQualification().trim() : null);
        student.setStream(request.getStream() != null ? request.getStream().trim() : null);
        student.setPassedOutYear(request.getPassedOutYear());
        student.setCollegeName(request.getCollegeName() != null ? request.getCollegeName().trim() : null);
        student.setExperienceType(request.getExperienceType());
        student.setJobGuarantee(request.getJobGuarantee() != null ? request.getJobGuarantee() : false);
        student.setBatch(batch);
        student.setStatus(StudentStatus.ACTIVE);
        student.setCreatedBy(currentUserId);
        student.setUpdatedBy(currentUserId);

        Student saved = studentRepository.save(student);

        StudentPortalAccountProvisioner.ProvisionedCredentials creds = null;
        if (!Boolean.FALSE.equals(request.getCreatePortalAccount())) {
            creds = portalAccountProvisioner
                    .provisionAccountForNewStudent(saved, currentUserId, request.getPortalPassword())
                    .orElse(null);
        }

        auditService.logEvent(
                currentUserId,
                "STUDENT_CREATED",
                "Student",
                saved.getId().toString(),
                null,
                "studentCode=" + saved.getStudentCode() + ", name=" + saved.getFullName(),
                ipAddress
        );

        StudentDto dto = mapToDto(saved);
        if (creds != null) {
            dto.setPortalAccountCreated(true);
            dto.setPortalUsername(creds.username());
            dto.setGeneratedPassword(creds.rawPassword());
            dto.setMustChangePassword(true);
        }
        return dto;
    }

    @Override
    @Transactional
    public StudentDto resetOrCreatePortalCredentials(Long studentId, Long currentUserId, String ipAddress) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + studentId));

        StudentPortalAccountProvisioner.ProvisionedCredentials creds =
                portalAccountProvisioner.resetOrCreatePortalCredentials(student, currentUserId);

        auditService.logEvent(
                currentUserId,
                creds.newlyCreated() ? "STUDENT_PORTAL_ACCOUNT_CREATED" : "STUDENT_PORTAL_PASSWORD_RESET",
                "Student",
                student.getId().toString(),
                null,
                "studentCode=" + student.getStudentCode() + ", portalUsername=" + creds.username(),
                ipAddress
        );

        StudentDto dto = mapToDto(student);
        dto.setPortalAccountCreated(true);
        dto.setPortalUsername(creds.username());
        dto.setGeneratedPassword(creds.rawPassword());
        dto.setMustChangePassword(true);
        return dto;
    }

    @Override
    @Transactional
    public StudentDto updateStudent(Long id, UpdateStudentRequest request, Long currentUserId, String ipAddress) {
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + id));

        // Enforce uniqueness when updating phone or email
        if (!student.getPhone().equals(request.getPhone().trim())) {
            if (studentRepository.existsByPhoneAndIdNot(request.getPhone().trim(), id)) {
                throw new ConflictException("Phone number already belongs to another student: " + request.getPhone());
            }
        }

        if (!student.getEmail().equalsIgnoreCase(request.getEmail().trim())) {
            if (studentRepository.existsByEmailAndIdNot(request.getEmail().trim().toLowerCase(), id)) {
                throw new ConflictException("Email already belongs to another student: " + request.getEmail());
            }
        }

        String oldValues = "fullName=" + student.getFullName() + ", phone=" + student.getPhone() + ", email=" + student.getEmail();

        student.setFullName(request.getFullName().trim());
        student.setPhone(request.getPhone().trim());
        student.setEmail(request.getEmail().trim().toLowerCase());
        student.setDateOfBirth(request.getDateOfBirth());
        student.setGender(request.getGender());
        student.setAddress(request.getAddress() != null ? request.getAddress().trim() : null);
        student.setEmergencyContact(request.getEmergencyContact() != null ? request.getEmergencyContact().trim() : null);
        student.setQualification(request.getQualification() != null ? request.getQualification().trim() : null);
        student.setStream(request.getStream() != null ? request.getStream().trim() : null);
        student.setPassedOutYear(request.getPassedOutYear());
        student.setCollegeName(request.getCollegeName() != null ? request.getCollegeName().trim() : null);
        student.setExperienceType(request.getExperienceType());
        if (request.getJobGuarantee() != null) {
            student.setJobGuarantee(request.getJobGuarantee());
        }
        if (request.getStatus() != null) {
            student.setStatus(request.getStatus());
        }
        student.setUpdatedBy(currentUserId);

        Student updated = studentRepository.save(student);

        String newValues = "fullName=" + updated.getFullName() + ", phone=" + updated.getPhone() + ", email=" + updated.getEmail();

        auditService.logEvent(
                currentUserId,
                "STUDENT_UPDATED",
                "Student",
                updated.getId().toString(),
                oldValues,
                newValues,
                ipAddress
        );

        return mapToDto(updated);
    }

    @Override
    @Transactional
    public StudentDto updateStudentStatus(Long id, StudentStatusUpdateRequest request, Long currentUserId, String ipAddress) {
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + id));

        StudentStatus oldStatus = student.getStatus();
        student.setStatus(request.getStatus());
        student.setUpdatedBy(currentUserId);

        Student updated = studentRepository.save(student);

        auditService.logEvent(
                currentUserId,
                "STUDENT_STATUS_CHANGED",
                "Student",
                updated.getId().toString(),
                "status=" + oldStatus,
                "status=" + request.getStatus(),
                ipAddress
        );

        return mapToDto(updated);
    }

    @Override
    @Transactional(readOnly = true)
    public ProfileCompletenessDto getProfileCompleteness(Long studentId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + studentId));

        int score = 0;
        List<String> completed = new ArrayList<>();
        List<String> missing = new ArrayList<>();

        // Full Name (10)
        if (StringUtils.hasText(student.getFullName())) { score += 10; completed.add("Full Name"); }
        else { missing.add("Full Name"); }

        // Phone (10)
        if (StringUtils.hasText(student.getPhone())) { score += 10; completed.add("Phone Number"); }
        else { missing.add("Phone Number"); }

        // Email (10)
        if (StringUtils.hasText(student.getEmail())) { score += 10; completed.add("Email Address"); }
        else { missing.add("Email Address"); }

        // Date of Birth (10)
        if (student.getDateOfBirth() != null) { score += 10; completed.add("Date of Birth"); }
        else { missing.add("Date of Birth"); }

        // Gender (5)
        if (student.getGender() != null) { score += 5; completed.add("Gender"); }
        else { missing.add("Gender"); }

        // Qualification (10)
        if (StringUtils.hasText(student.getQualification())) { score += 10; completed.add("Qualification"); }
        else { missing.add("Qualification"); }

        // Stream (5)
        if (StringUtils.hasText(student.getStream())) { score += 5; completed.add("Stream / Specialization"); }
        else { missing.add("Stream / Specialization"); }

        // Passed Out Year (5)
        if (student.getPassedOutYear() != null && student.getPassedOutYear() > 0) { score += 5; completed.add("Passing Year"); }
        else { missing.add("Passing Year"); }

        // College Name (5)
        if (StringUtils.hasText(student.getCollegeName())) { score += 5; completed.add("College / Institute"); }
        else { missing.add("College / Institute"); }

        // Address (10)
        if (StringUtils.hasText(student.getAddress())) { score += 10; completed.add("Permanent Address"); }
        else { missing.add("Permanent Address"); }

        // Emergency Contact (10)
        if (StringUtils.hasText(student.getEmergencyContact())) { score += 10; completed.add("Emergency Contact"); }
        else { missing.add("Emergency Contact"); }

        // Photo / Documents (10)
        long docCount = studentDocumentRepository.countByStudentId(student.getId());
        if (StringUtils.hasText(student.getPhotoPath()) || docCount > 0) {
            score += 10;
            completed.add("Profile Photo / Documents");
        } else {
            missing.add("Profile Photo / Documents");
        }

        String level = (score >= 85) ? "EXCELLENT" : (score >= 65) ? "GOOD" : "INCOMPLETE";

        return ProfileCompletenessDto.builder()
                .studentId(student.getId())
                .score(score)
                .completedFields(completed)
                .missingFields(missing)
                .statusLevel(level)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public DuplicateCheckResponse checkDuplicate(DuplicateCheckRequest request) {
        if (request == null) {
            return DuplicateCheckResponse.builder().duplicateFound(false).matches(Collections.emptyList()).build();
        }

        List<DuplicateCheckResponse.DuplicateMatchDto> matches = new ArrayList<>();
        Long excludeId = request.getExcludeStudentId();

        // 1. Phone match
        if (StringUtils.hasText(request.getPhone())) {
            String phoneClean = request.getPhone().trim();
            studentRepository.findByPhone(phoneClean).ifPresent(existing -> {
                if (excludeId == null || !existing.getId().equals(excludeId)) {
                    matches.add(DuplicateCheckResponse.DuplicateMatchDto.builder()
                            .id(existing.getId())
                            .studentCode(existing.getStudentCode())
                            .fullName(existing.getFullName())
                            .phone(existing.getPhone())
                            .email(existing.getEmail())
                            .batchNumber(existing.getBatch().getBatchNumber())
                            .matchField("PHONE")
                            .build());
                }
            });
        }

        // 2. Email match
        if (StringUtils.hasText(request.getEmail())) {
            String emailClean = request.getEmail().trim().toLowerCase();
            studentRepository.findByEmail(emailClean).ifPresent(existing -> {
                if (excludeId == null || !existing.getId().equals(excludeId)) {
                    boolean alreadyIn = matches.stream().anyMatch(m -> m.getId().equals(existing.getId()));
                    if (alreadyIn) {
                        matches.stream().filter(m -> m.getId().equals(existing.getId()))
                                .forEach(m -> m.setMatchField("PHONE & EMAIL"));
                    } else {
                        matches.add(DuplicateCheckResponse.DuplicateMatchDto.builder()
                                .id(existing.getId())
                                .studentCode(existing.getStudentCode())
                                .fullName(existing.getFullName())
                                .phone(existing.getPhone())
                                .email(existing.getEmail())
                                .batchNumber(existing.getBatch().getBatchNumber())
                                .matchField("EMAIL")
                                .build());
                    }
                }
            });
        }

        return DuplicateCheckResponse.builder()
                .duplicateFound(!matches.isEmpty())
                .matches(matches)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public List<StudentTimelineEventDto> getStudentTimeline(Long studentId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + studentId));

        List<StudentTimelineEventDto> events = new ArrayList<>();

        // 1. Enrollment Event
        events.add(StudentTimelineEventDto.builder()
                .id("enroll-" + student.getId())
                .eventType("ENROLLMENT")
                .title("Student Enrolled")
                .description(String.format("Assigned deterministic ID %s in Batch #%d (%s)",
                        student.getStudentCode(), student.getBatch().getBatchNumber(), student.getBatch().getBatchName()))
                .status("COMPLETED")
                .timestamp(student.getCreatedAt() != null ? student.getCreatedAt() : LocalDateTime.now().minusMonths(1))
                .iconType("user")
                .badgeColor("primary")
                .build());

        // 2. Payments
        List<Payment> payments = paymentRepository.findByStudentIdOrderByPaymentDateDescIdDesc(studentId);
        for (Payment p : payments) {
            events.add(StudentTimelineEventDto.builder()
                    .id("pay-" + p.getId())
                    .eventType("FEE_PAYMENT")
                    .title("Fee Payment Received")
                    .description(String.format("Payment of ₹%s via %s (Receipt: %s)",
                            p.getAmount().toPlainString(), p.getPaymentMethod(), p.getReceiptNumber()))
                    .status(p.getStatus().name())
                    .timestamp(p.getPaymentDate().atTime(12, 0))
                    .iconType("wallet")
                    .badgeColor("success")
                    .build());
        }

        // 3. Exams
        List<ExamAttempt> exams = examAttemptRepository.findPublishedResultsByStudentId(studentId);
        for (ExamAttempt ea : exams) {
            events.add(StudentTimelineEventDto.builder()
                    .id("exam-" + ea.getId())
                    .eventType("EXAM")
                    .title("Exam Result Published: " + ea.getOnlineExam().getExamName())
                    .description(String.format("Scored %.1f%% (%s) in %s",
                            ea.getPercentage(), ea.getResult(), ea.getOnlineExam().getExamName()))
                    .status(ea.getResult() != null ? ea.getResult().name() : "EVALUATED")
                    .timestamp(ea.getSubmittedAt() != null ? ea.getSubmittedAt() : ea.getCreatedAt())
                    .iconType("quiz")
                    .badgeColor("info")
                    .build());
        }

        // 4. Documents
        List<StudentDocument> docs = studentDocumentRepository.findByStudentIdOrderByUploadedAtDesc(studentId);
        for (StudentDocument doc : docs) {
            events.add(StudentTimelineEventDto.builder()
                    .id("doc-" + doc.getId())
                    .eventType("DOCUMENT_UPLOAD")
                    .title("Document Uploaded: " + doc.getDocumentType())
                    .description(String.format("%s (v%d) uploaded", doc.getFileName(), doc.getVersion()))
                    .status(doc.getStatus())
                    .timestamp(doc.getUploadedAt() != null ? doc.getUploadedAt() : LocalDateTime.now())
                    .iconType("file")
                    .badgeColor("secondary")
                    .build());
        }

        // 5. Follow-ups
        List<StudentFollowUp> followUps = followUpRepository.findByStudentIdOrderByDueDateDescCreatedAtDesc(studentId);
        for (StudentFollowUp f : followUps) {
            events.add(StudentTimelineEventDto.builder()
                    .id("follow-" + f.getId())
                    .eventType("FOLLOW_UP")
                    .title("Counselling Follow-up: " + f.getPurpose())
                    .description(f.getNotes() != null ? f.getNotes() : "Follow-up scheduled for " + f.getDueDate())
                    .status(f.getStatus().name())
                    .timestamp(f.getCreatedAt() != null ? f.getCreatedAt() : f.getDueDate().atTime(10, 0))
                    .iconType("phone")
                    .badgeColor("warning")
                    .build());
        }

        // 6. Certificates
        List<Certificate> certs = certificateRepository.findByStudentIdOrderByCreatedAtDesc(studentId);
        for (Certificate c : certs) {
            events.add(StudentTimelineEventDto.builder()
                    .id("cert-" + c.getId())
                    .eventType("CERTIFICATE")
                    .title("Certificate Issued: " + c.getCertificateNumber())
                    .description(String.format("Course completion certificate issued for %s%s",
                            c.getCourse().getCourseName(), c.getIsOverride() ? " (Administrative Override)" : ""))
                    .status(c.getStatus().name())
                    .timestamp(c.getCreatedAt() != null ? c.getCreatedAt() : c.getIssueDate().atTime(12, 0))
                    .iconType("award")
                    .badgeColor("success")
                    .build());
        }

        // Sort descending by timestamp
        events.sort((a, b) -> b.getTimestamp().compareTo(a.getTimestamp()));

        return events;
    }

    private StudentDto mapToDto(Student student) {
        Batch batch = student.getBatch();
        return StudentDto.builder()
                .id(student.getId())
                .studentCode(student.getStudentCode())
                .fullName(student.getFullName())
                .phone(student.getPhone())
                .email(student.getEmail())
                .dateOfBirth(student.getDateOfBirth())
                .gender(student.getGender())
                .address(student.getAddress())
                .emergencyContact(student.getEmergencyContact())
                .qualification(student.getQualification())
                .stream(student.getStream())
                .passedOutYear(student.getPassedOutYear())
                .collegeName(student.getCollegeName())
                .experienceType(student.getExperienceType())
                .jobGuarantee(student.getJobGuarantee())
                .batchId(batch.getId())
                .batchNumber(batch.getBatchNumber())
                .batchName(batch.getBatchName())
                .courseId(batch.getCourse().getId())
                .courseName(batch.getCourse().getCourseName())
                .courseFee(batch.getCourse().getFee())
                .status(student.getStatus())
                .photoPath(student.getPhotoPath())
                .portalAccountCreated(student.getUser() != null)
                .portalUsername(student.getUser() != null ? student.getUser().getUsername() : null)
                .mustChangePassword(student.getUser() != null && Boolean.TRUE.equals(student.getUser().getMustChangePassword()))
                .createdAt(student.getCreatedAt())
                .updatedAt(student.getUpdatedAt())
                .build();
    }
}
