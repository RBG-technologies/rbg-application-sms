package com.rbg.institute.service;

import com.rbg.institute.dto.student.*;
import com.rbg.institute.enums.StudentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface StudentService {

    Page<StudentDto> getStudents(
            String search,
            Long batchId,
            Long courseId,
            StudentStatus status,
            Boolean jobGuarantee,
            Integer passedOutYear,
            Pageable pageable
    );

    StudentDto getStudentById(Long id);

    StudentDto getStudentByCode(String studentCode);

    StudentDto createStudent(CreateStudentRequest request, Long currentUserId, String ipAddress);

    StudentDto updateStudent(Long id, UpdateStudentRequest request, Long currentUserId, String ipAddress);

    StudentDto updateStudentStatus(Long id, StudentStatusUpdateRequest request, Long currentUserId, String ipAddress);

    ProfileCompletenessDto getProfileCompleteness(Long studentId);

    DuplicateCheckResponse checkDuplicate(DuplicateCheckRequest request);

    List<StudentTimelineEventDto> getStudentTimeline(Long studentId);

    StudentDto resetOrCreatePortalCredentials(Long studentId, Long currentUserId, String ipAddress);
}
