package com.rbg.institute.service.impl;

import com.rbg.institute.dto.onlineexam.*;
import com.rbg.institute.dto.question.QuestionOptionDto;
import com.rbg.institute.entity.*;
import com.rbg.institute.enums.AttemptStatus;
import com.rbg.institute.enums.OnlineExamStatus;
import com.rbg.institute.enums.OnlineExamType;
import com.rbg.institute.enums.StudentStatus;
import com.rbg.institute.exception.ConflictException;
import com.rbg.institute.exception.ResourceNotFoundException;
import com.rbg.institute.repository.*;
import com.rbg.institute.service.AuditService;
import com.rbg.institute.service.OnlineExamService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.extern.slf4j.Slf4j;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class OnlineExamServiceImpl implements OnlineExamService {

    private final OnlineExamRepository onlineExamRepository;
    private final ExamQuestionRepository examQuestionRepository;
    private final QuestionRepository questionRepository;
    private final CourseRepository courseRepository;
    private final BatchRepository batchRepository;
    private final StudentRepository studentRepository;
    private final ExamAttemptRepository examAttemptRepository;
    private final SystemSettingRepository systemSettingRepository;
    private final AuditService auditService;
    private final com.rbg.institute.service.NotificationService notificationService;

    @Override
    @Transactional(readOnly = true)
    public Page<OnlineExamSummaryDto> searchExams(
            String search,
            Long courseId,
            Long batchId,
            OnlineExamType examType,
            OnlineExamStatus status,
            Pageable pageable
    ) {
        return onlineExamRepository.searchExams(search, courseId, batchId, examType, status, pageable)
                .map(this::mapToSummaryDto);
    }

    @Override
    @Transactional(readOnly = true)
    public OnlineExamDto getExamById(Long id) {
        OnlineExam exam = onlineExamRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Exam not found with id: " + id));
        return mapToDetailedDto(exam);
    }

    @Override
    @Transactional
    public OnlineExamDto createExam(CreateOnlineExamRequest request, Long userId) {
        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + request.getCourseId()));

        Batch batch = batchRepository.findById(request.getBatchId())
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + request.getBatchId()));

        if (!batch.getCourse().getId().equals(course.getId())) {
            throw new IllegalArgumentException("Selected batch does not belong to the selected course");
        }

        OnlineExam exam = new OnlineExam();
        exam.setExamName(request.getExamName().trim());
        exam.setExamType(request.getExamType() != null ? request.getExamType() : OnlineExamType.TOPIC_TEST);
        exam.setCourse(course);
        exam.setBatch(batch);
        exam.setSubject(request.getSubject() != null ? request.getSubject().trim() : null);
        exam.setDescription(request.getDescription());
        exam.setExamDate(request.getExamDate());
        exam.setStartDatetime(request.getStartDatetime());
        exam.setEndDatetime(request.getEndDatetime());
        exam.setDurationMinutes(request.getDurationMinutes());
        exam.setMaxMarks(BigDecimal.ZERO);
        exam.setPassingMarks(request.getPassingMarks() != null ? request.getPassingMarks() : BigDecimal.ZERO);
        exam.setStatus(OnlineExamStatus.DRAFT);
        exam.setCreatedBy(userId);

        OnlineExam saved = onlineExamRepository.save(exam);
        auditService.logEvent(userId, "EXAM_CREATED", "OnlineExam", saved.getId().toString(), null, saved.getExamName(), null);

        return mapToDetailedDto(saved);
    }

    @Override
    @Transactional
    public OnlineExamDto updateExam(Long id, UpdateOnlineExamRequest request, Long userId) {
        OnlineExam exam = onlineExamRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Exam not found with id: " + id));

        if (exam.getStatus() != OnlineExamStatus.DRAFT) {
            long attemptCount = examAttemptRepository.countByOnlineExamId(id);
            if (attemptCount > 0 && !exam.getBatch().getId().equals(request.getBatchId())) {
                throw new ConflictException("Cannot change batch for an exam that already has attempts");
            }
        }

        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + request.getCourseId()));

        Batch batch = batchRepository.findById(request.getBatchId())
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + request.getBatchId()));

        exam.setExamName(request.getExamName().trim());
        if (request.getExamType() != null) exam.setExamType(request.getExamType());
        exam.setCourse(course);
        exam.setBatch(batch);
        exam.setSubject(request.getSubject() != null ? request.getSubject().trim() : null);
        exam.setDescription(request.getDescription());
        exam.setExamDate(request.getExamDate());
        exam.setStartDatetime(request.getStartDatetime());
        exam.setEndDatetime(request.getEndDatetime());
        exam.setDurationMinutes(request.getDurationMinutes());
        if (request.getPassingMarks() != null) exam.setPassingMarks(request.getPassingMarks());
        if (request.getStatus() != null) exam.setStatus(request.getStatus());
        exam.setUpdatedBy(userId);

        OnlineExam updated = onlineExamRepository.save(exam);
        auditService.logEvent(userId, "EXAM_UPDATED", "OnlineExam", updated.getId().toString(), null, updated.getExamName(), null);

        return mapToDetailedDto(updated);
    }

    @Override
    @Transactional
    public OnlineExamDto selectQuestions(Long id, SelectQuestionsRequest request, Long userId) {
        OnlineExam exam = onlineExamRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Exam not found with id: " + id));

        long attemptCount = examAttemptRepository.countByOnlineExamId(id);
        if (attemptCount > 0) {
            throw new ConflictException("Cannot modify questions for an exam that has already been attempted by students");
        }

        exam.getExamQuestions().clear();

        BigDecimal totalMarks = BigDecimal.ZERO;

        for (int i = 0; i < request.getQuestionIds().size(); i++) {
            Long qId = request.getQuestionIds().get(i);
            Question q = questionRepository.findById(qId)
                    .orElseThrow(() -> new ResourceNotFoundException("Question not found with id: " + qId));

            ExamQuestion eq = new ExamQuestion();
            eq.setOnlineExam(exam);
            eq.setQuestion(q);
            eq.setSortOrder(i + 1);
            eq.setMarks(q.getMarks());
            exam.getExamQuestions().add(eq);

            totalMarks = totalMarks.add(q.getMarks());
        }

        exam.setMaxMarks(totalMarks);

        // Calculate default passing marks if passing marks was zero or not set
        if (exam.getPassingMarks() == null || exam.getPassingMarks().compareTo(BigDecimal.ZERO) == 0) {
            BigDecimal minPct = getMinimumPassingPercentage();
            BigDecimal calculatedPassing = totalMarks.multiply(minPct)
                    .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            exam.setPassingMarks(calculatedPassing);
        }

        exam.setUpdatedBy(userId);
        OnlineExam saved = onlineExamRepository.save(exam);
        auditService.logEvent(userId, "EXAM_QUESTIONS_UPDATED", "OnlineExam", id.toString(), null, "Assigned " + exam.getExamQuestions().size() + " questions", null);

        return mapToDetailedDto(saved);
    }

    @Override
    @Transactional
    public OnlineExamDto publishExam(Long id, Long userId) {
        OnlineExam exam = onlineExamRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Exam not found with id: " + id));

        if (exam.getExamQuestions() == null || exam.getExamQuestions().isEmpty()) {
            throw new IllegalArgumentException("Cannot publish exam without selecting questions");
        }

        exam.setStatus(OnlineExamStatus.PUBLISHED);
        exam.setUpdatedBy(userId);
        OnlineExam saved = onlineExamRepository.save(exam);
        auditService.logEvent(userId, "EXAM_PUBLISHED", "OnlineExam", id.toString(), null, "Status set to PUBLISHED", null);

        try {
            notificationService.notifyExamPublished(saved.getId());
        } catch (Exception e) {
            log.warn("Fail-safe: Failed to trigger notification for published exam {}: {}", saved.getId(), e.getMessage());
        }

        return mapToDetailedDto(saved);
    }

    @Override
    @Transactional
    public OnlineExamDto closeExam(Long id, Long userId) {
        OnlineExam exam = onlineExamRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Exam not found with id: " + id));

        exam.setStatus(OnlineExamStatus.CLOSED);
        exam.setUpdatedBy(userId);
        OnlineExam saved = onlineExamRepository.save(exam);
        auditService.logEvent(userId, "EXAM_CLOSED", "OnlineExam", id.toString(), null, "Status set to CLOSED", null);

        return mapToDetailedDto(saved);
    }

    @Override
    @Transactional
    public OnlineExamDto cancelExam(Long id, Long userId) {
        OnlineExam exam = onlineExamRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Exam not found with id: " + id));

        exam.setStatus(OnlineExamStatus.CANCELLED);
        exam.setUpdatedBy(userId);
        OnlineExam saved = onlineExamRepository.save(exam);
        auditService.logEvent(userId, "EXAM_CANCELLED", "OnlineExam", id.toString(), null, "Status set to CANCELLED", null);

        return mapToDetailedDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public OnlineExamDto getExamPreview(Long id) {
        return getExamById(id);
    }

    @Override
    @Transactional(readOnly = true)
    public OnlineExamSummaryDto getExamMonitoring(Long id) {
        OnlineExam exam = onlineExamRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Exam not found with id: " + id));

        return mapToSummaryDto(exam);
    }

    private BigDecimal getMinimumPassingPercentage() {
        return systemSettingRepository.findBySettingKey("exam.minimum_percentage")
                .map(setting -> {
                    try {
                        return new BigDecimal(setting.getSettingValue().trim());
                    } catch (Exception e) {
                        return BigDecimal.valueOf(70);
                    }
                })
                .orElse(BigDecimal.valueOf(70));
    }

    private OnlineExamSummaryDto mapToSummaryDto(OnlineExam e) {
        long totalAssigned = studentRepository.findByBatchIdAndStatus(e.getBatch().getId(), StudentStatus.ACTIVE).size();
        long totalAttempts = examAttemptRepository.countByOnlineExamId(e.getId());
        long submittedCount = examAttemptRepository.countByOnlineExamIdAndStatus(e.getId(), AttemptStatus.SUBMITTED)
                + examAttemptRepository.countByOnlineExamIdAndStatus(e.getId(), AttemptStatus.AUTO_SUBMITTED)
                + examAttemptRepository.countByOnlineExamIdAndStatus(e.getId(), AttemptStatus.EVALUATED);

        return OnlineExamSummaryDto.builder()
                .id(e.getId())
                .examName(e.getExamName())
                .examType(e.getExamType())
                .courseId(e.getCourse().getId())
                .courseName(e.getCourse().getCourseName())
                .batchId(e.getBatch().getId())
                .batchNumber(e.getBatch().getBatchNumber() != null ? String.valueOf(e.getBatch().getBatchNumber()) : null)
                .batchName(e.getBatch().getBatchName())
                .subject(e.getSubject())
                .examDate(e.getExamDate())
                .durationMinutes(e.getDurationMinutes())
                .maxMarks(e.getMaxMarks())
                .passingMarks(e.getPassingMarks())
                .status(e.getStatus())
                .totalQuestions(e.getExamQuestions() != null ? e.getExamQuestions().size() : 0)
                .totalAssigned(totalAssigned)
                .totalAttempts(totalAttempts)
                .submittedCount(submittedCount)
                .createdAt(e.getCreatedAt())
                .build();
    }

    private OnlineExamDto mapToDetailedDto(OnlineExam e) {
        List<ExamQuestionItemDto> questions = new ArrayList<>();
        if (e.getExamQuestions() != null) {
            questions = e.getExamQuestions().stream()
                    .map(eq -> {
                        Question q = eq.getQuestion();
                        List<QuestionOptionDto> options = q.getOptions() != null
                                ? q.getOptions().stream().map(o -> QuestionOptionDto.builder()
                                .id(o.getId())
                                .optionLabel(o.getOptionLabel())
                                .optionText(o.getOptionText())
                                .isCorrect(o.getIsCorrect())
                                .sortOrder(o.getSortOrder())
                                .build()).collect(Collectors.toList())
                                : new ArrayList<>();

                        return ExamQuestionItemDto.builder()
                                .id(eq.getId())
                                .questionId(q.getId())
                                .sortOrder(eq.getSortOrder())
                                .marks(eq.getMarks())
                                .subject(q.getSubject())
                                .topic(q.getTopic())
                                .questionType(q.getQuestionType())
                                .questionText(q.getQuestionText())
                                .difficulty(q.getDifficulty())
                                .explanation(q.getExplanation())
                                .evaluationGuide(q.getEvaluationGuide())
                                .options(options)
                                .build();
                    }).collect(Collectors.toList());
        }

        return OnlineExamDto.builder()
                .id(e.getId())
                .examName(e.getExamName())
                .examType(e.getExamType())
                .courseId(e.getCourse().getId())
                .courseName(e.getCourse().getCourseName())
                .batchId(e.getBatch().getId())
                .batchNumber(e.getBatch().getBatchNumber() != null ? String.valueOf(e.getBatch().getBatchNumber()) : null)
                .batchName(e.getBatch().getBatchName())
                .subject(e.getSubject())
                .description(e.getDescription())
                .examDate(e.getExamDate())
                .startDatetime(e.getStartDatetime())
                .endDatetime(e.getEndDatetime())
                .durationMinutes(e.getDurationMinutes())
                .maxMarks(e.getMaxMarks())
                .passingMarks(e.getPassingMarks())
                .status(e.getStatus())
                .totalQuestions(questions.size())
                .questions(questions)
                .createdAt(e.getCreatedAt())
                .updatedAt(e.getUpdatedAt())
                .build();
    }
}
