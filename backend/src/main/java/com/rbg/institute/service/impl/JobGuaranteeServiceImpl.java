package com.rbg.institute.service.impl;

import com.rbg.institute.dto.jobguarantee.EnrollStudentsRequest;
import com.rbg.institute.dto.jobguarantee.JobGuaranteeCandidateDto;
import com.rbg.institute.dto.jobguarantee.JobGuaranteeEnrollmentDto;
import com.rbg.institute.dto.jobguarantee.UpdateEnrollmentStatusRequest;
import com.rbg.institute.entity.JobGuaranteeEnrollment;
import com.rbg.institute.entity.Student;
import com.rbg.institute.enums.JobGuaranteeStatus;
import com.rbg.institute.enums.StudentStatus;
import com.rbg.institute.exception.ConflictException;
import com.rbg.institute.exception.ResourceNotFoundException;
import com.rbg.institute.repository.JobGuaranteeEnrollmentRepository;
import com.rbg.institute.repository.StudentRepository;
import com.rbg.institute.service.AuditService;
import com.rbg.institute.service.JobGuaranteeService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class JobGuaranteeServiceImpl implements JobGuaranteeService {

    private final JobGuaranteeEnrollmentRepository enrollmentRepository;
    private final StudentRepository studentRepository;
    private final AuditService auditService;

    @Override
    @Transactional(readOnly = true)
    public List<JobGuaranteeCandidateDto> searchCandidates(String search, Long courseId, Long batchId) {
        // Search students
        Page<Student> students = studentRepository.searchStudents(
                search,
                batchId,
                courseId,
                StudentStatus.ACTIVE,
                null,
                null,
                Pageable.unpaged()
        );

        return students.getContent().stream().map(student -> {
            Optional<JobGuaranteeEnrollment> activeOpt = enrollmentRepository.findByStudentIdAndStatus(student.getId(), JobGuaranteeStatus.ACTIVE);
            boolean isEnrolled = activeOpt.isPresent();
            JobGuaranteeStatus status = activeOpt.map(JobGuaranteeEnrollment::getStatus).orElse(null);

            return JobGuaranteeCandidateDto.builder()
                    .studentId(student.getId())
                    .studentCode(student.getStudentCode())
                    .studentName(student.getFullName())
                    .phone(student.getPhone())
                    .email(student.getEmail())
                    .courseId(student.getBatch().getCourse().getId())
                    .courseName(student.getBatch().getCourse().getCourseName())
                    .batchId(student.getBatch().getId())
                    .batchNumber(student.getBatch().getBatchNumber())
                    .isAlreadyEnrolled(isEnrolled)
                    .currentEnrollmentStatus(status)
                    .build();
        }).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<JobGuaranteeEnrollmentDto> getActiveEnrollments(Long courseId, Long batchId, String search) {
        return enrollmentRepository.findActiveEnrollments(JobGuaranteeStatus.ACTIVE, courseId, batchId, search)
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public Page<JobGuaranteeEnrollmentDto> searchEnrollments(Long courseId, Long batchId, String search, JobGuaranteeStatus status, Pageable pageable) {
        return enrollmentRepository.searchEnrollments(status, courseId, batchId, search, pageable)
                .map(this::mapToDto);
    }

    @Override
    @Transactional
    public List<JobGuaranteeEnrollmentDto> enrollStudents(EnrollStudentsRequest request, Long currentUserId) {
        List<JobGuaranteeEnrollmentDto> results = new ArrayList<>();

        for (Long studentId : request.getStudentIds()) {
            Student student = studentRepository.findById(studentId)
                    .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + studentId));

            // Validate student is not already actively enrolled
            boolean alreadyActive = enrollmentRepository.existsByStudentIdAndStatus(studentId, JobGuaranteeStatus.ACTIVE);
            if (alreadyActive) {
                throw new ConflictException("Student " + student.getStudentCode() + " (" + student.getFullName() + ") is already enrolled in Job Guarantee.");
            }

            JobGuaranteeEnrollment enrollment = new JobGuaranteeEnrollment();
            enrollment.setStudent(student);
            enrollment.setEnrollmentDate(request.getEnrollmentDate());
            enrollment.setStartDate(request.getStartDate());
            enrollment.setStatus(JobGuaranteeStatus.ACTIVE);
            enrollment.setRemarks(request.getRemarks());

            JobGuaranteeEnrollment saved = enrollmentRepository.save(enrollment);

            // Update student jobGuarantee flag to true without modifying main course or batch
            student.setJobGuarantee(true);
            studentRepository.save(student);

            auditService.logEvent(
                    currentUserId,
                    "JOB_GUARANTEE_STUDENT_ENROLLED",
                    "JOB_GUARANTEE_ENROLLMENT",
                    saved.getId().toString(),
                    null,
                    String.format("Enrolled student %s (%s) into Job Guarantee", student.getStudentCode(), student.getFullName()),
                    null
            );

            results.add(mapToDto(saved));
        }

        return results;
    }

    @Override
    @Transactional
    public JobGuaranteeEnrollmentDto updateEnrollmentStatus(Long enrollmentId, UpdateEnrollmentStatusRequest request, Long currentUserId) {
        JobGuaranteeEnrollment enrollment = enrollmentRepository.findById(enrollmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Job Guarantee Enrollment not found with id: " + enrollmentId));

        JobGuaranteeStatus oldStatus = enrollment.getStatus();
        enrollment.setStatus(request.getStatus());
        if (request.getEndDate() != null) {
            enrollment.setEndDate(request.getEndDate());
        } else if (request.getStatus() != JobGuaranteeStatus.ACTIVE && enrollment.getEndDate() == null) {
            enrollment.setEndDate(LocalDate.now());
        }

        if (request.getRemarks() != null) {
            enrollment.setRemarks(request.getRemarks());
        }

        JobGuaranteeEnrollment updated = enrollmentRepository.save(enrollment);

        // If no active enrollments remaining, update student flag
        Student student = enrollment.getStudent();
        boolean hasActive = enrollmentRepository.existsByStudentIdAndStatus(student.getId(), JobGuaranteeStatus.ACTIVE);
        if (!hasActive) {
            student.setJobGuarantee(false);
            studentRepository.save(student);
        }

        auditService.logEvent(
                currentUserId,
                "JOB_GUARANTEE_STUDENT_UPDATED",
                "JOB_GUARANTEE_ENROLLMENT",
                updated.getId().toString(),
                String.format("Status: %s", oldStatus),
                String.format("Status: %s", request.getStatus()),
                null
        );

        return mapToDto(updated);
    }

    @Override
    @Transactional(readOnly = true)
    public List<JobGuaranteeEnrollmentDto> getStudentEnrollments(Long studentId) {
        return enrollmentRepository.findByStudentIdOrderByCreatedAtDesc(studentId)
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    private JobGuaranteeEnrollmentDto mapToDto(JobGuaranteeEnrollment enrollment) {
        Student s = enrollment.getStudent();
        return JobGuaranteeEnrollmentDto.builder()
                .id(enrollment.getId())
                .studentId(s.getId())
                .studentCode(s.getStudentCode())
                .studentName(s.getFullName())
                .phone(s.getPhone())
                .email(s.getEmail())
                .courseId(s.getBatch().getCourse().getId())
                .courseName(s.getBatch().getCourse().getCourseName())
                .batchId(s.getBatch().getId())
                .batchNumber(s.getBatch().getBatchNumber())
                .enrollmentDate(enrollment.getEnrollmentDate())
                .startDate(enrollment.getStartDate())
                .endDate(enrollment.getEndDate())
                .status(enrollment.getStatus())
                .remarks(enrollment.getRemarks())
                .build();
    }
}
