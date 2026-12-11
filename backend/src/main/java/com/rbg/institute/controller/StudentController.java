package com.rbg.institute.controller;

import com.rbg.institute.dto.ApiResponse;
import com.rbg.institute.dto.fee.StudentFeeProfileDto;
import com.rbg.institute.dto.onlineexam.Student360ExamPerformanceDto;
import com.rbg.institute.dto.student.*;
import com.rbg.institute.enums.StudentStatus;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.ExamEvaluationService;
import com.rbg.institute.service.FeeService;
import com.rbg.institute.service.StudentService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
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
@RequestMapping("/api/students")
@RequiredArgsConstructor
public class StudentController {

    private final StudentService studentService;
    private final ExamEvaluationService examEvaluationService;
    private final FeeService feeService;

    @GetMapping
    @PreAuthorize("hasAuthority('STUDENT_VIEW')")
    public ResponseEntity<ApiResponse<Page<StudentDto>>> getStudents(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long batchId,
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) StudentStatus status,
            @RequestParam(required = false) Boolean jobGuarantee,
            @RequestParam(required = false) Integer passedOutYear,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "id") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir
    ) {
        Sort sort = sortDir.equalsIgnoreCase("desc") ? Sort.by(sortBy).descending() : Sort.by(sortBy).ascending();
        Page<StudentDto> students = studentService.getStudents(
                search, batchId, courseId, status, jobGuarantee, passedOutYear, PageRequest.of(page, size, sort)
        );
        return ResponseEntity.ok(ApiResponse.success(students));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('STUDENT_VIEW')")
    public ResponseEntity<ApiResponse<StudentDto>> getStudentById(@PathVariable Long id) {
        StudentDto student = studentService.getStudentById(id);
        return ResponseEntity.ok(ApiResponse.success(student));
    }

    @GetMapping("/code/{studentCode}")
    @PreAuthorize("hasAuthority('STUDENT_VIEW')")
    public ResponseEntity<ApiResponse<StudentDto>> getStudentByCode(@PathVariable String studentCode) {
        StudentDto student = studentService.getStudentByCode(studentCode);
        return ResponseEntity.ok(ApiResponse.success(student));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('STUDENT_CREATE')")
    public ResponseEntity<ApiResponse<StudentDto>> createStudent(
            @Valid @RequestBody CreateStudentRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            HttpServletRequest servletRequest
    ) {
        String ipAddress = servletRequest.getRemoteAddr();
        StudentDto created = studentService.createStudent(request, userDetails.getId(), ipAddress);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Student registered successfully", created));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('STUDENT_UPDATE')")
    public ResponseEntity<ApiResponse<StudentDto>> updateStudent(
            @PathVariable Long id,
            @Valid @RequestBody UpdateStudentRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            HttpServletRequest servletRequest
    ) {
        String ipAddress = servletRequest.getRemoteAddr();
        StudentDto updated = studentService.updateStudent(id, request, userDetails.getId(), ipAddress);
        return ResponseEntity.ok(ApiResponse.success("Student updated successfully", updated));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('STUDENT_UPDATE')")
    public ResponseEntity<ApiResponse<StudentDto>> updateStudentStatus(
            @PathVariable Long id,
            @Valid @RequestBody StudentStatusUpdateRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            HttpServletRequest servletRequest
    ) {
        String ipAddress = servletRequest.getRemoteAddr();
        StudentDto updated = studentService.updateStudentStatus(id, request, userDetails.getId(), ipAddress);
        return ResponseEntity.ok(ApiResponse.success("Student status updated successfully", updated));
    }

    @GetMapping("/{id}/exam-performance")
    @PreAuthorize("hasAuthority('STUDENT_VIEW') or hasAuthority('RESULT_VIEW')")
    public ResponseEntity<ApiResponse<Student360ExamPerformanceDto>> getStudentExamPerformance(
            @PathVariable Long id
    ) {
        Student360ExamPerformanceDto performance = examEvaluationService.getStudent360ExamPerformance(id);
        return ResponseEntity.ok(ApiResponse.success(performance));
    }

    @GetMapping("/{id}/fees")
    @PreAuthorize("hasAuthority('STUDENT_VIEW') or hasAuthority('FEE_VIEW')")
    public ResponseEntity<ApiResponse<StudentFeeProfileDto>> getStudentFeeProfile(
            @PathVariable Long id
    ) {
        StudentFeeProfileDto profile = feeService.getStudentFeeProfile(id);
        return ResponseEntity.ok(ApiResponse.success(profile));
    }

    @GetMapping("/{id}/completeness")
    @PreAuthorize("hasAuthority('STUDENT_VIEW')")
    public ResponseEntity<ApiResponse<ProfileCompletenessDto>> getProfileCompleteness(@PathVariable Long id) {
        ProfileCompletenessDto completeness = studentService.getProfileCompleteness(id);
        return ResponseEntity.ok(ApiResponse.success(completeness));
    }

    @PostMapping("/check-duplicate")
    @PreAuthorize("hasAnyAuthority('STUDENT_CREATE', 'STUDENT_UPDATE', 'ROLE_ADMIN', 'ROLE_SUPER_ADMIN', 'ROLE_COUNSELLOR')")
    public ResponseEntity<ApiResponse<DuplicateCheckResponse>> checkDuplicate(
            @RequestBody DuplicateCheckRequest request) {
        DuplicateCheckResponse response = studentService.checkDuplicate(request);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/{id}/timeline")
    @PreAuthorize("hasAuthority('STUDENT_VIEW')")
    public ResponseEntity<ApiResponse<List<StudentTimelineEventDto>>> getStudentTimeline(@PathVariable Long id) {
        List<StudentTimelineEventDto> timeline = studentService.getStudentTimeline(id);
        return ResponseEntity.ok(ApiResponse.success(timeline));
    }

    @PostMapping("/{id}/portal-credentials")
    @PreAuthorize("hasAnyAuthority('STUDENT_CREATE', 'STUDENT_UPDATE', 'ROLE_SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<StudentDto>> resetOrCreatePortalCredentials(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            HttpServletRequest servletRequest
    ) {
        String ipAddress = servletRequest.getRemoteAddr();
        StudentDto dto = studentService.resetOrCreatePortalCredentials(id, userDetails.getId(), ipAddress);
        return ResponseEntity.ok(ApiResponse.success("Student portal login credentials generated.", dto));
    }
}
