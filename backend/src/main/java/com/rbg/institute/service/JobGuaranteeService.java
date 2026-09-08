package com.rbg.institute.service;

import com.rbg.institute.dto.jobguarantee.EnrollStudentsRequest;
import com.rbg.institute.dto.jobguarantee.JobGuaranteeCandidateDto;
import com.rbg.institute.dto.jobguarantee.JobGuaranteeEnrollmentDto;
import com.rbg.institute.dto.jobguarantee.UpdateEnrollmentStatusRequest;
import com.rbg.institute.enums.JobGuaranteeStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface JobGuaranteeService {
    List<JobGuaranteeCandidateDto> searchCandidates(String search, Long courseId, Long batchId);
    List<JobGuaranteeEnrollmentDto> getActiveEnrollments(Long courseId, Long batchId, String search);
    Page<JobGuaranteeEnrollmentDto> searchEnrollments(Long courseId, Long batchId, String search, JobGuaranteeStatus status, Pageable pageable);
    List<JobGuaranteeEnrollmentDto> enrollStudents(EnrollStudentsRequest request, Long currentUserId);
    JobGuaranteeEnrollmentDto updateEnrollmentStatus(Long enrollmentId, UpdateEnrollmentStatusRequest request, Long currentUserId);
    List<JobGuaranteeEnrollmentDto> getStudentEnrollments(Long studentId);
}
