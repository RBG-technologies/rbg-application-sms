package com.rbg.institute.controller;

import com.rbg.institute.dto.ApiResponse;
import com.rbg.institute.dto.onlineexam.*;
import com.rbg.institute.entity.Student;
import com.rbg.institute.exception.ResourceNotFoundException;
import com.rbg.institute.repository.StudentRepository;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.ExamAttemptService;
import com.rbg.institute.service.ExamEvaluationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/student/exams")
@RequiredArgsConstructor
public class StudentExamController {

    private final ExamAttemptService examAttemptService;
    private final ExamEvaluationService examEvaluationService;
    private final StudentRepository studentRepository;

    @GetMapping("/available")
    @PreAuthorize("hasAuthority('STUDENT_EXAM_TAKE') or hasAuthority('EXAM_VIEW')")
    public ResponseEntity<ApiResponse<List<StudentAvailableExamDto>>> getAvailableExams(
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Student student = resolveStudent(userDetails);
        List<StudentAvailableExamDto> exams = examAttemptService.getAvailableExamsForStudent(student.getId());
        return ResponseEntity.ok(ApiResponse.success(exams));
    }

    @PostMapping("/{examId}/start")
    @PreAuthorize("hasAuthority('STUDENT_EXAM_TAKE') or hasAuthority('EXAM_VIEW')")
    public ResponseEntity<ApiResponse<StartExamResponseDto>> startExam(
            @PathVariable Long examId,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Student student = resolveStudent(userDetails);
        StartExamResponseDto response = examAttemptService.startOrResumeExam(examId, student.getId());
        return ResponseEntity.ok(ApiResponse.success("Exam started successfully", response));
    }

    @GetMapping("/attempts/{attemptId}")
    @PreAuthorize("hasAuthority('STUDENT_EXAM_TAKE') or hasAuthority('EXAM_VIEW')")
    public ResponseEntity<ApiResponse<StartExamResponseDto>> getAttemptState(
            @PathVariable Long attemptId,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Student student = resolveStudent(userDetails);
        StartExamResponseDto response = examAttemptService.getAttemptState(attemptId, student.getId());
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PutMapping("/attempts/{attemptId}/answers")
    @PreAuthorize("hasAuthority('STUDENT_EXAM_TAKE') or hasAuthority('EXAM_VIEW')")
    public ResponseEntity<ApiResponse<SaveAnswerResponseDto>> saveAnswer(
            @PathVariable Long attemptId,
            @Valid @RequestBody SaveAnswerRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Student student = resolveStudent(userDetails);
        SaveAnswerResponseDto response = examAttemptService.saveAnswer(attemptId, student.getId(), request);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PostMapping("/attempts/{attemptId}/submit")
    @PreAuthorize("hasAuthority('STUDENT_EXAM_TAKE') or hasAuthority('EXAM_VIEW')")
    public ResponseEntity<ApiResponse<SubmitExamResponseDto>> submitExam(
            @PathVariable Long attemptId,
            @RequestParam(defaultValue = "false") boolean autoSubmit,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Student student = resolveStudent(userDetails);
        SubmitExamResponseDto response = examAttemptService.submitExam(attemptId, student.getId(), autoSubmit);
        return ResponseEntity.ok(ApiResponse.success("Exam submitted successfully", response));
    }

    @GetMapping("/results/{attemptId}")
    @PreAuthorize("hasAuthority('STUDENT_EXAM_TAKE') or hasAuthority('RESULT_VIEW')")
    public ResponseEntity<ApiResponse<StudentExamDetailResultDto>> getResult(
            @PathVariable Long attemptId,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Student student = resolveStudent(userDetails);
        StudentExamDetailResultDto result = examEvaluationService.getStudentPublishedResult(attemptId, student.getId());
        return ResponseEntity.ok(ApiResponse.success(result));
    }

    private Student resolveStudent(CustomUserDetails userDetails) {
        if (userDetails == null) {
            throw new AccessDeniedException("User is not authenticated");
        }

        // 1. Try finding by user_id
        if (userDetails.getId() != null) {
            var byUserId = studentRepository.findByUserId(userDetails.getId());
            if (byUserId.isPresent()) {
                return byUserId.get();
            }
        }

        // 2. Try finding by student code matching username
        var byCode = studentRepository.findByStudentCode(userDetails.getUsername());
        if (byCode.isPresent()) {
            return byCode.get();
        }

        // 3. Try finding by email
        if (userDetails.getEmail() != null) {
            var allStudents = studentRepository.findAll();
            for (Student s : allStudents) {
                if (userDetails.getEmail().equalsIgnoreCase(s.getEmail())) {
                    return s;
                }
            }
        }

        throw new AccessDeniedException("No student profile linked to user account: " + userDetails.getUsername() + ". Please contact administrator.");
    }
}
