package com.rbg.institute.service.impl;

import com.rbg.institute.dto.question.*;
import com.rbg.institute.entity.Course;
import com.rbg.institute.entity.Question;
import com.rbg.institute.entity.QuestionOption;
import com.rbg.institute.enums.QuestionDifficulty;
import com.rbg.institute.enums.QuestionStatus;
import com.rbg.institute.enums.QuestionType;
import com.rbg.institute.exception.ConflictException;
import com.rbg.institute.exception.ResourceNotFoundException;
import com.rbg.institute.repository.CourseRepository;
import com.rbg.institute.repository.ExamQuestionRepository;
import com.rbg.institute.repository.QuestionOptionRepository;
import com.rbg.institute.repository.QuestionRepository;
import com.rbg.institute.service.AuditService;
import com.rbg.institute.service.QuestionService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class QuestionServiceImpl implements QuestionService {

    private final QuestionRepository questionRepository;
    private final QuestionOptionRepository questionOptionRepository;
    private final CourseRepository courseRepository;
    private final ExamQuestionRepository examQuestionRepository;
    private final AuditService auditService;

    @Override
    @Transactional(readOnly = true)
    public Page<QuestionDto> searchQuestions(
            String search,
            Long courseId,
            String subject,
            String topic,
            QuestionType questionType,
            QuestionDifficulty difficulty,
            QuestionStatus status,
            Pageable pageable
    ) {
        return questionRepository.searchQuestions(search, courseId, subject, topic, questionType, difficulty, status, pageable)
                .map(this::mapToDto);
    }

    @Override
    @Transactional(readOnly = true)
    public QuestionDto getQuestionById(Long id) {
        Question question = questionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Question not found with id: " + id));
        return mapToDto(question);
    }

    @Override
    @Transactional
    public QuestionDto createQuestion(CreateQuestionRequest request, Long userId) {
        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + request.getCourseId()));

        validateOptions(request.getQuestionType(), request.getOptions());

        Question question = new Question();
        question.setCourse(course);
        question.setSubject(request.getSubject().trim());
        question.setTopic(request.getTopic().trim());
        question.setQuestionType(request.getQuestionType());
        question.setQuestionText(request.getQuestionText().trim());
        question.setDifficulty(request.getDifficulty() != null ? request.getDifficulty() : QuestionDifficulty.MEDIUM);
        question.setMarks(request.getMarks());
        question.setExplanation(request.getExplanation());
        question.setEvaluationGuide(request.getEvaluationGuide());
        question.setStatus(QuestionStatus.ACTIVE);
        question.setCreatedBy(userId);

        Question saved = questionRepository.save(question);

        if (request.getOptions() != null && !request.getOptions().isEmpty()) {
            List<QuestionOption> options = new ArrayList<>();
            for (int i = 0; i < request.getOptions().size(); i++) {
                CreateQuestionOptionRequest optReq = request.getOptions().get(i);
                QuestionOption opt = new QuestionOption();
                opt.setQuestion(saved);
                opt.setOptionLabel(optReq.getOptionLabel().trim());
                opt.setOptionText(optReq.getOptionText().trim());
                opt.setIsCorrect(Boolean.TRUE.equals(optReq.getIsCorrect()));
                opt.setSortOrder(optReq.getSortOrder() != null ? optReq.getSortOrder() : i);
                opt.setCreatedBy(userId);
                options.add(opt);
            }
            questionOptionRepository.saveAll(options);
            saved.setOptions(options);
        }

        auditService.logEvent(userId, "QUESTION_CREATED", "Question", saved.getId().toString(), null, saved.getQuestionText(), null);

        return mapToDto(saved);
    }

    @Override
    @Transactional
    public QuestionDto updateQuestion(Long id, UpdateQuestionRequest request, Long userId) {
        Question question = questionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Question not found with id: " + id));

        // Rule 42: Restrict drastic edits if question is already used in exams
        boolean inUse = examQuestionRepository.existsByQuestionId(id);
        if (inUse && question.getQuestionType() != request.getQuestionType()) {
            throw new ConflictException("Cannot change question type for question already assigned to an exam. Create a new question instead.");
        }

        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + request.getCourseId()));

        validateOptions(request.getQuestionType(), request.getOptions());

        question.setCourse(course);
        question.setSubject(request.getSubject().trim());
        question.setTopic(request.getTopic().trim());
        question.setQuestionType(request.getQuestionType());
        question.setQuestionText(request.getQuestionText().trim());
        if (request.getDifficulty() != null) {
            question.setDifficulty(request.getDifficulty());
        }
        question.setMarks(request.getMarks());
        question.setExplanation(request.getExplanation());
        question.setEvaluationGuide(request.getEvaluationGuide());
        if (request.getStatus() != null) {
            question.setStatus(request.getStatus());
        }
        question.setUpdatedBy(userId);

        // Update options
        question.getOptions().clear();

        if (request.getOptions() != null && !request.getOptions().isEmpty()) {
            for (int i = 0; i < request.getOptions().size(); i++) {
                CreateQuestionOptionRequest optReq = request.getOptions().get(i);
                QuestionOption opt = new QuestionOption();
                opt.setQuestion(question);
                opt.setOptionLabel(optReq.getOptionLabel().trim());
                opt.setOptionText(optReq.getOptionText().trim());
                opt.setIsCorrect(Boolean.TRUE.equals(optReq.getIsCorrect()));
                opt.setSortOrder(optReq.getSortOrder() != null ? optReq.getSortOrder() : i);
                opt.setCreatedBy(userId);
                question.getOptions().add(opt);
            }
        }

        Question updated = questionRepository.save(question);
        auditService.logEvent(userId, "QUESTION_UPDATED", "Question", updated.getId().toString(), null, updated.getQuestionText(), null);

        return mapToDto(updated);
    }

    @Override
    @Transactional
    public void deactivateQuestion(Long id, Long userId) {
        Question question = questionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Question not found with id: " + id));
        question.setStatus(QuestionStatus.INACTIVE);
        question.setUpdatedBy(userId);
        questionRepository.save(question);
        auditService.logEvent(userId, "QUESTION_DEACTIVATED", "Question", id.toString(), null, "Status changed to INACTIVE", null);
    }

    @Override
    @Transactional(readOnly = true)
    public List<String> getSubjectsByCourse(Long courseId) {
        return questionRepository.findDistinctSubjectsByCourseId(courseId);
    }

    @Override
    @Transactional(readOnly = true)
    public List<String> getTopicsByCourseAndSubject(Long courseId, String subject) {
        return questionRepository.findDistinctTopicsByCourseIdAndSubject(courseId, subject);
    }

    private void validateOptions(QuestionType type, List<CreateQuestionOptionRequest> options) {
        if (type == QuestionType.MCQ_SINGLE) {
            if (options == null || options.size() < 2) {
                throw new IllegalArgumentException("Single choice MCQ requires at least 2 options");
            }
            long correctCount = options.stream().filter(o -> Boolean.TRUE.equals(o.getIsCorrect())).count();
            if (correctCount != 1) {
                throw new IllegalArgumentException("Single choice MCQ must have exactly one correct option");
            }
        } else if (type == QuestionType.MCQ_MULTIPLE) {
            if (options == null || options.size() < 2) {
                throw new IllegalArgumentException("Multiple choice question requires at least 2 options");
            }
            long correctCount = options.stream().filter(o -> Boolean.TRUE.equals(o.getIsCorrect())).count();
            if (correctCount < 1) {
                throw new IllegalArgumentException("Multiple choice question must have at least one correct option");
            }
        } else if (type == QuestionType.TRUE_FALSE) {
            if (options == null || options.size() != 2) {
                throw new IllegalArgumentException("True/False question must have exactly 2 options (True, False)");
            }
            long correctCount = options.stream().filter(o -> Boolean.TRUE.equals(o.getIsCorrect())).count();
            if (correctCount != 1) {
                throw new IllegalArgumentException("True/False question must have exactly one correct option");
            }
        }
    }

    private QuestionDto mapToDto(Question q) {
        List<QuestionOptionDto> options = q.getOptions() != null
                ? q.getOptions().stream().map(o -> QuestionOptionDto.builder()
                .id(o.getId())
                .optionLabel(o.getOptionLabel())
                .optionText(o.getOptionText())
                .isCorrect(o.getIsCorrect())
                .sortOrder(o.getSortOrder())
                .build()).collect(Collectors.toList())
                : new ArrayList<>();

        return QuestionDto.builder()
                .id(q.getId())
                .courseId(q.getCourse().getId())
                .courseName(q.getCourse().getCourseName())
                .subject(q.getSubject())
                .topic(q.getTopic())
                .questionType(q.getQuestionType())
                .questionText(q.getQuestionText())
                .difficulty(q.getDifficulty())
                .marks(q.getMarks())
                .explanation(q.getExplanation())
                .evaluationGuide(q.getEvaluationGuide())
                .status(q.getStatus())
                .options(options)
                .createdAt(q.getCreatedAt())
                .updatedAt(q.getUpdatedAt())
                .build();
    }
}
