package com.rbg.institute.controller;

import com.rbg.institute.dto.ApiResponse;
import com.rbg.institute.dto.question.CreateQuestionRequest;
import com.rbg.institute.dto.question.QuestionDto;
import com.rbg.institute.dto.question.UpdateQuestionRequest;
import com.rbg.institute.enums.QuestionDifficulty;
import com.rbg.institute.enums.QuestionStatus;
import com.rbg.institute.enums.QuestionType;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.QuestionService;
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
@RequestMapping("/api/questions")
@RequiredArgsConstructor
public class QuestionController {

    private final QuestionService questionService;

    @GetMapping
    @PreAuthorize("hasAuthority('QUESTION_VIEW')")
    public ResponseEntity<ApiResponse<Page<QuestionDto>>> searchQuestions(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) String subject,
            @RequestParam(required = false) String topic,
            @RequestParam(required = false) QuestionType questionType,
            @RequestParam(required = false) QuestionDifficulty difficulty,
            @RequestParam(required = false) QuestionStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "id") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir
    ) {
        Sort sort = sortDir.equalsIgnoreCase("desc") ? Sort.by(sortBy).descending() : Sort.by(sortBy).ascending();
        Page<QuestionDto> questions = questionService.searchQuestions(
                search, courseId, subject, topic, questionType, difficulty, status, PageRequest.of(page, size, sort)
        );
        return ResponseEntity.ok(ApiResponse.success(questions));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('QUESTION_VIEW')")
    public ResponseEntity<ApiResponse<QuestionDto>> getQuestionById(@PathVariable Long id) {
        QuestionDto question = questionService.getQuestionById(id);
        return ResponseEntity.ok(ApiResponse.success(question));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('QUESTION_CREATE')")
    public ResponseEntity<ApiResponse<QuestionDto>> createQuestion(
            @Valid @RequestBody CreateQuestionRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Long userId = userDetails != null ? userDetails.getId() : null;
        QuestionDto created = questionService.createQuestion(request, userId);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Question created successfully", created));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('QUESTION_UPDATE')")
    public ResponseEntity<ApiResponse<QuestionDto>> updateQuestion(
            @PathVariable Long id,
            @Valid @RequestBody UpdateQuestionRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Long userId = userDetails != null ? userDetails.getId() : null;
        QuestionDto updated = questionService.updateQuestion(id, request, userId);
        return ResponseEntity.ok(ApiResponse.success("Question updated successfully", updated));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('QUESTION_DELETE')")
    public ResponseEntity<ApiResponse<Void>> deactivateQuestion(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Long userId = userDetails != null ? userDetails.getId() : null;
        questionService.deactivateQuestion(id, userId);
        return ResponseEntity.ok(ApiResponse.success("Question deactivated successfully", null));
    }

    @GetMapping("/courses/{courseId}/subjects")
    @PreAuthorize("hasAuthority('QUESTION_VIEW')")
    public ResponseEntity<ApiResponse<List<String>>> getSubjectsByCourse(@PathVariable Long courseId) {
        List<String> subjects = questionService.getSubjectsByCourse(courseId);
        return ResponseEntity.ok(ApiResponse.success(subjects));
    }

    @GetMapping("/courses/{courseId}/subjects/{subject}/topics")
    @PreAuthorize("hasAuthority('QUESTION_VIEW')")
    public ResponseEntity<ApiResponse<List<String>>> getTopicsByCourseAndSubject(
            @PathVariable Long courseId,
            @PathVariable String subject
    ) {
        List<String> topics = questionService.getTopicsByCourseAndSubject(courseId, subject);
        return ResponseEntity.ok(ApiResponse.success(topics));
    }
}
