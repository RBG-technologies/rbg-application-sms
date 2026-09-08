package com.rbg.institute.controller;

import com.rbg.institute.dto.ApiResponse;
import com.rbg.institute.dto.onlineexam.*;
import com.rbg.institute.enums.OnlineExamStatus;
import com.rbg.institute.enums.OnlineExamType;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.ExamEvaluationService;
import com.rbg.institute.service.OnlineExamService;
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

@RestController
@RequestMapping("/api/online-exams")
@RequiredArgsConstructor
public class OnlineExamController {

    private final OnlineExamService onlineExamService;
    private final ExamEvaluationService examEvaluationService;

    @GetMapping
    @PreAuthorize("hasAuthority('EXAM_VIEW')")
    public ResponseEntity<ApiResponse<Page<OnlineExamSummaryDto>>> searchExams(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) Long batchId,
            @RequestParam(required = false) OnlineExamType examType,
            @RequestParam(required = false) OnlineExamStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "id") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir
    ) {
        Sort sort = sortDir.equalsIgnoreCase("desc") ? Sort.by(sortBy).descending() : Sort.by(sortBy).ascending();
        Page<OnlineExamSummaryDto> exams = onlineExamService.searchExams(
                search, courseId, batchId, examType, status, PageRequest.of(page, size, sort)
        );
        return ResponseEntity.ok(ApiResponse.success(exams));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('EXAM_VIEW')")
    public ResponseEntity<ApiResponse<OnlineExamDto>> getExamById(@PathVariable Long id) {
        OnlineExamDto exam = onlineExamService.getExamById(id);
        return ResponseEntity.ok(ApiResponse.success(exam));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('EXAM_CREATE')")
    public ResponseEntity<ApiResponse<OnlineExamDto>> createExam(
            @Valid @RequestBody CreateOnlineExamRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Long userId = userDetails != null ? userDetails.getId() : null;
        OnlineExamDto created = onlineExamService.createExam(request, userId);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Exam created successfully", created));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('EXAM_UPDATE')")
    public ResponseEntity<ApiResponse<OnlineExamDto>> updateExam(
            @PathVariable Long id,
            @Valid @RequestBody UpdateOnlineExamRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Long userId = userDetails != null ? userDetails.getId() : null;
        OnlineExamDto updated = onlineExamService.updateExam(id, request, userId);
        return ResponseEntity.ok(ApiResponse.success("Exam updated successfully", updated));
    }

    @PostMapping("/{id}/questions")
    @PreAuthorize("hasAuthority('EXAM_UPDATE')")
    public ResponseEntity<ApiResponse<OnlineExamDto>> selectQuestions(
            @PathVariable Long id,
            @Valid @RequestBody SelectQuestionsRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Long userId = userDetails != null ? userDetails.getId() : null;
        OnlineExamDto updated = onlineExamService.selectQuestions(id, request, userId);
        return ResponseEntity.ok(ApiResponse.success("Exam questions updated successfully", updated));
    }

    @PostMapping("/{id}/publish")
    @PreAuthorize("hasAuthority('EXAM_PUBLISH')")
    public ResponseEntity<ApiResponse<OnlineExamDto>> publishExam(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Long userId = userDetails != null ? userDetails.getId() : null;
        OnlineExamDto published = onlineExamService.publishExam(id, userId);
        return ResponseEntity.ok(ApiResponse.success("Exam published successfully", published));
    }

    @PostMapping("/{id}/close")
    @PreAuthorize("hasAuthority('EXAM_UPDATE')")
    public ResponseEntity<ApiResponse<OnlineExamDto>> closeExam(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Long userId = userDetails != null ? userDetails.getId() : null;
        OnlineExamDto closed = onlineExamService.closeExam(id, userId);
        return ResponseEntity.ok(ApiResponse.success("Exam closed successfully", closed));
    }

    @PostMapping("/{id}/cancel")
    @PreAuthorize("hasAuthority('EXAM_UPDATE')")
    public ResponseEntity<ApiResponse<OnlineExamDto>> cancelExam(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Long userId = userDetails != null ? userDetails.getId() : null;
        OnlineExamDto cancelled = onlineExamService.cancelExam(id, userId);
        return ResponseEntity.ok(ApiResponse.success("Exam cancelled successfully", cancelled));
    }

    @GetMapping("/{id}/preview")
    @PreAuthorize("hasAuthority('EXAM_VIEW')")
    public ResponseEntity<ApiResponse<OnlineExamDto>> getExamPreview(@PathVariable Long id) {
        OnlineExamDto preview = onlineExamService.getExamPreview(id);
        return ResponseEntity.ok(ApiResponse.success(preview));
    }

    @GetMapping("/{id}/monitoring")
    @PreAuthorize("hasAuthority('EXAM_VIEW')")
    public ResponseEntity<ApiResponse<OnlineExamSummaryDto>> getExamMonitoring(@PathVariable Long id) {
        OnlineExamSummaryDto monitoring = onlineExamService.getExamMonitoring(id);
        return ResponseEntity.ok(ApiResponse.success(monitoring));
    }

    @GetMapping("/{id}/results")
    @PreAuthorize("hasAuthority('RESULT_VIEW')")
    public ResponseEntity<ApiResponse<ExamResultsSummaryDto>> getExamResultsSummary(@PathVariable Long id) {
        ExamResultsSummaryDto results = examEvaluationService.getExamResultsSummary(id);
        return ResponseEntity.ok(ApiResponse.success(results));
    }

    @GetMapping("/attempts/{attemptId}/evaluation")
    @PreAuthorize("hasAuthority('EXAM_EVALUATE')")
    public ResponseEntity<ApiResponse<AttemptEvaluationDetailsDto>> getAttemptForEvaluation(@PathVariable Long attemptId) {
        AttemptEvaluationDetailsDto details = examEvaluationService.getAttemptForEvaluation(attemptId);
        return ResponseEntity.ok(ApiResponse.success(details));
    }

    @PostMapping("/evaluate")
    @PreAuthorize("hasAuthority('EXAM_EVALUATE')")
    public ResponseEntity<ApiResponse<AttemptEvaluationDetailsDto>> evaluateDescriptiveAnswer(
            @Valid @RequestBody EvaluateDescriptiveRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Long userId = userDetails != null ? userDetails.getId() : null;
        AttemptEvaluationDetailsDto evaluated = examEvaluationService.evaluateDescriptiveAnswer(request, userId);
        return ResponseEntity.ok(ApiResponse.success("Evaluation saved successfully", evaluated));
    }

    @PostMapping("/{id}/publish-results")
    @PreAuthorize("hasAuthority('EXAM_RESULT_PUBLISH')")
    public ResponseEntity<ApiResponse<Void>> publishResults(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Long userId = userDetails != null ? userDetails.getId() : null;
        examEvaluationService.publishResults(id, userId);
        return ResponseEntity.ok(ApiResponse.success("Results published successfully", null));
    }
}
