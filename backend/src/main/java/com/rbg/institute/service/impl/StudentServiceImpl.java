package com.rbg.institute.service.impl;

import com.rbg.institute.dto.student.CreateStudentRequest;
import com.rbg.institute.dto.student.StudentDto;
import com.rbg.institute.dto.student.StudentStatusUpdateRequest;
import com.rbg.institute.dto.student.UpdateStudentRequest;
import com.rbg.institute.entity.Batch;
import com.rbg.institute.entity.Student;
import com.rbg.institute.enums.BatchStatus;
import com.rbg.institute.enums.StudentStatus;
import com.rbg.institute.exception.ConflictException;
import com.rbg.institute.exception.ResourceNotFoundException;
import com.rbg.institute.repository.BatchRepository;
import com.rbg.institute.repository.StudentRepository;
import com.rbg.institute.service.AuditService;
import com.rbg.institute.service.StudentCodeGenerator;
import com.rbg.institute.service.StudentService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class StudentServiceImpl implements StudentService {

    private final StudentRepository studentRepository;
    private final BatchRepository batchRepository;
    private final StudentCodeGenerator studentCodeGenerator;
    private final AuditService auditService;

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
        Batch batch = batchRepository.findById(request.getBatchId())
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + request.getBatchId()));

        if (batch.getStatus() == BatchStatus.COMPLETED || batch.getStatus() == BatchStatus.CANCELLED) {
            throw new ConflictException("Cannot enroll student in " + batch.getStatus() + " batch");
        }

        String trimmedPhone = request.getPhone().trim();
        if (studentRepository.existsByPhone(trimmedPhone)) {
            throw new ConflictException("A student with phone number '" + trimmedPhone + "' already exists");
        }

        String trimmedEmail = request.getEmail().trim().toLowerCase();
        if (studentRepository.existsByEmail(trimmedEmail)) {
            throw new ConflictException("A student with email address '" + trimmedEmail + "' already exists");
        }

        // Generate sequential, concurrency-safe student code (e.g. RBG760001)
        String generatedCode = studentCodeGenerator.generateStudentCode(batch);

        Student student = new Student();
        student.setStudentCode(generatedCode);
        student.setFullName(request.getFullName().trim());
        student.setPhone(trimmedPhone);
        student.setEmail(trimmedEmail);
        student.setDateOfBirth(request.getDateOfBirth());
        student.setGender(request.getGender());
        student.setAddress(request.getAddress() != null ? request.getAddress().trim() : null);
        student.setEmergencyContact(request.getEmergencyContact() != null ? request.getEmergencyContact().trim() : null);
        student.setQualification(request.getQualification().trim());
        student.setStream(request.getStream() != null ? request.getStream().trim() : null);
        student.setPassedOutYear(request.getPassedOutYear());
        student.setCollegeName(request.getCollegeName() != null ? request.getCollegeName().trim() : null);
        student.setExperienceType(request.getExperienceType());
        student.setJobGuarantee(request.getJobGuarantee() != null ? request.getJobGuarantee() : false);
        student.setBatch(batch);
        student.setStatus(StudentStatus.ACTIVE);
        student.setPhotoPath(request.getPhotoPath());
        student.setCreatedBy(currentUserId);
        student.setUpdatedBy(currentUserId);

        Student saved = studentRepository.save(student);

        auditService.logEvent(
                currentUserId,
                "STUDENT_CREATED",
                "Student",
                saved.getId().toString(),
                null,
                String.format("Created student %s (%s) under batch %d", saved.getFullName(), saved.getStudentCode(), batch.getBatchNumber()),
                ipAddress
        );

        return mapToDto(saved);
    }

    @Override
    @Transactional
    public StudentDto updateStudent(Long id, UpdateStudentRequest request, Long currentUserId, String ipAddress) {
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + id));

        String trimmedPhone = request.getPhone().trim();
        if (studentRepository.existsByPhoneAndIdNot(trimmedPhone, id)) {
            throw new ConflictException("A student with phone number '" + trimmedPhone + "' already exists");
        }

        String trimmedEmail = request.getEmail().trim().toLowerCase();
        if (studentRepository.existsByEmailAndIdNot(trimmedEmail, id)) {
            throw new ConflictException("A student with email address '" + trimmedEmail + "' already exists");
        }

        if (request.getBatchId() != null && !request.getBatchId().equals(student.getBatch().getId())) {
            Batch newBatch = batchRepository.findById(request.getBatchId())
                    .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + request.getBatchId()));
            student.setBatch(newBatch);
            // CRITICAL RULE: Student code remains immutable even if batch changes
        }

        student.setFullName(request.getFullName().trim());
        student.setPhone(trimmedPhone);
        student.setEmail(trimmedEmail);
        student.setDateOfBirth(request.getDateOfBirth());
        student.setGender(request.getGender());
        student.setAddress(request.getAddress() != null ? request.getAddress().trim() : null);
        student.setEmergencyContact(request.getEmergencyContact() != null ? request.getEmergencyContact().trim() : null);
        student.setQualification(request.getQualification().trim());
        student.setStream(request.getStream() != null ? request.getStream().trim() : null);
        student.setPassedOutYear(request.getPassedOutYear());
        student.setCollegeName(request.getCollegeName() != null ? request.getCollegeName().trim() : null);
        if (request.getExperienceType() != null) {
            student.setExperienceType(request.getExperienceType());
        }
        if (request.getJobGuarantee() != null) {
            student.setJobGuarantee(request.getJobGuarantee());
        }
        if (request.getStatus() != null) {
            student.setStatus(request.getStatus());
        }
        if (request.getPhotoPath() != null) {
            student.setPhotoPath(request.getPhotoPath());
        }
        student.setUpdatedBy(currentUserId);

        Student updated = studentRepository.save(student);

        auditService.logEvent(
                currentUserId,
                "STUDENT_UPDATED",
                "Student",
                updated.getId().toString(),
                null,
                String.format("Updated student %s (%s)", updated.getFullName(), updated.getStudentCode()),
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
                .createdAt(student.getCreatedAt())
                .updatedAt(student.getUpdatedAt())
                .build();
    }
}
