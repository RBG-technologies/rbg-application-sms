package com.rbg.institute.service.impl;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.rbg.institute.dto.onlineexam.*;
import com.rbg.institute.dto.question.QuestionOptionStudentDto;
import com.rbg.institute.dto.question.QuestionStudentDto;
import com.rbg.institute.entity.*;
import com.rbg.institute.enums.*;
import com.rbg.institute.exception.ConflictException;
import com.rbg.institute.exception.ResourceNotFoundException;
import com.rbg.institute.repository.*;
import com.rbg.institute.service.AuditService;
import com.rbg.institute.service.ExamAttemptService;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ExamAttemptServiceImpl implements ExamAttemptService {

    private static final Logger log = LoggerFactory.getLogger(ExamAttemptServiceImpl.class);

    private final OnlineExamRepository onlineExamRepository;
    private final ExamAttemptRepository examAttemptRepository;
    private final ExamAnswerRepository examAnswerRepository;
    private final StudentRepository studentRepository;
    private final QuestionRepository questionRepository;
    private final AuditService auditService;
    private final ObjectMapper objectMapper;

    @Override
    @Transactional(readOnly = true)
    public List<StudentAvailableExamDto> getAvailableExamsForStudent(Long studentId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + studentId));

        Long batchId = student.getBatch().getId();
        List<OnlineExamStatus> allowedStatuses = List.of(OnlineExamStatus.PUBLISHED, OnlineExamStatus.ACTIVE, OnlineExamStatus.RESULT_PUBLISHED);
        List<OnlineExam> exams = onlineExamRepository.findByBatchIdAndStatusIn(batchId, allowedStatuses);

        List<StudentAvailableExamDto> result = new ArrayList<>();
        for (OnlineExam exam : exams) {
            Optional<ExamAttempt> attemptOpt = examAttemptRepository.findByOnlineExamIdAndStudentId(exam.getId(), studentId);

            StudentAvailableExamDto.StudentAvailableExamDtoBuilder builder = StudentAvailableExamDto.builder()
                    .examId(exam.getId())
                    .examName(exam.getExamName())
                    .examType(exam.getExamType())
                    .courseName(exam.getCourse().getCourseName())
                    .batchNumber(exam.getBatch().getBatchNumber() != null ? String.valueOf(exam.getBatch().getBatchNumber()) : null)
                    .subject(exam.getSubject())
                    .description(exam.getDescription())
                    .examDate(exam.getExamDate())
                    .durationMinutes(exam.getDurationMinutes())
                    .maxMarks(exam.getMaxMarks())
                    .passingMarks(exam.getPassingMarks())
                    .totalQuestions(exam.getExamQuestions() != null ? exam.getExamQuestions().size() : 0)
                    .examStatus(exam.getStatus())
                    .isResultPublished(exam.getStatus() == OnlineExamStatus.RESULT_PUBLISHED);

            if (attemptOpt.isPresent()) {
                ExamAttempt attempt = attemptOpt.get();
                builder.attemptId(attempt.getId())
                        .attemptStatus(attempt.getStatus())
                        .startedAt(attempt.getStartedAt())
                        .expiresAt(attempt.getExpiresAt())
                        .submittedAt(attempt.getSubmittedAt());

                if (exam.getStatus() == OnlineExamStatus.RESULT_PUBLISHED) {
                    builder.score(attempt.getScore())
                            .percentage(attempt.getPercentage())
                            .result(attempt.getResult());
                }
            }

            result.add(builder.build());
        }

        return result;
    }

    @Override
    @Transactional
    public StartExamResponseDto startOrResumeExam(Long examId, Long studentId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + studentId));

        OnlineExam exam = onlineExamRepository.findById(examId)
                .orElseThrow(() -> new ResourceNotFoundException("Exam not found with id: " + examId));

        if (!exam.getBatch().getId().equals(student.getBatch().getId())) {
            throw new AccessDeniedException("You are not enrolled in the batch assigned to this exam");
        }

        if (exam.getStatus() != OnlineExamStatus.PUBLISHED && exam.getStatus() != OnlineExamStatus.ACTIVE) {
            throw new IllegalArgumentException("Exam is not currently available for taking (Status: " + exam.getStatus() + ")");
        }

        LocalDateTime now = LocalDateTime.now();

        Optional<ExamAttempt> existingAttemptOpt = examAttemptRepository.findByOnlineExamIdAndStudentId(examId, studentId);
        if (existingAttemptOpt.isPresent()) {
            ExamAttempt attempt = existingAttemptOpt.get();
            if (attempt.getStatus() == AttemptStatus.IN_PROGRESS) {
                // Check if time expired
                if (now.isAfter(attempt.getExpiresAt())) {
                    submitExamInternal(attempt, true);
                    throw new ConflictException("Exam duration has expired and your exam has been automatically submitted");
                }
                // Resume existing in-progress attempt
                return buildStartExamResponse(attempt, exam, now);
            } else {
                throw new ConflictException("You have already completed or submitted this exam");
            }
        }

        // Create new attempt
        ExamAttempt newAttempt = new ExamAttempt();
        newAttempt.setOnlineExam(exam);
        newAttempt.setStudent(student);
        newAttempt.setStartedAt(now);
        newAttempt.setExpiresAt(now.plusMinutes(exam.getDurationMinutes()));
        newAttempt.setStatus(AttemptStatus.IN_PROGRESS);
        newAttempt.setResult(AttemptResult.PENDING);
        newAttempt.setCreatedBy(student.getUser() != null ? student.getUser().getId() : null);

        ExamAttempt savedAttempt = examAttemptRepository.save(newAttempt);
        auditService.logEvent(newAttempt.getCreatedBy(), "EXAM_STARTED", "ExamAttempt", savedAttempt.getId().toString(), null, "Started exam: " + exam.getExamName(), null);

        return buildStartExamResponse(savedAttempt, exam, now);
    }

    @Override
    @Transactional
    public StartExamResponseDto getAttemptState(Long attemptId, Long studentId) {
        ExamAttempt attempt = examAttemptRepository.findById(attemptId)
                .orElseThrow(() -> new ResourceNotFoundException("Exam attempt not found with id: " + attemptId));

        if (!attempt.getStudent().getId().equals(studentId)) {
            throw new AccessDeniedException("You do not have permission to access this exam attempt");
        }

        LocalDateTime now = LocalDateTime.now();
        if (attempt.getStatus() == AttemptStatus.IN_PROGRESS && now.isAfter(attempt.getExpiresAt())) {
            submitExamInternal(attempt, true);
            throw new ConflictException("Exam duration has expired and your exam has been automatically submitted");
        }

        return buildStartExamResponse(attempt, attempt.getOnlineExam(), now);
    }

    @Override
    @Transactional
    public SaveAnswerResponseDto saveAnswer(Long attemptId, Long studentId, SaveAnswerRequest request) {
        ExamAttempt attempt = examAttemptRepository.findById(attemptId)
                .orElseThrow(() -> new ResourceNotFoundException("Exam attempt not found with id: " + attemptId));

        if (!attempt.getStudent().getId().equals(studentId)) {
            throw new AccessDeniedException("You do not have permission to modify this exam attempt");
        }

        if (attempt.getStatus() != AttemptStatus.IN_PROGRESS) {
            throw new ConflictException("Cannot save answer. Exam attempt is already " + attempt.getStatus());
        }

        LocalDateTime now = LocalDateTime.now();
        if (now.isAfter(attempt.getExpiresAt())) {
            submitExamInternal(attempt, true);
            throw new ConflictException("Exam time has expired. Your exam has been automatically submitted");
        }

        Question question = questionRepository.findById(request.getQuestionId())
                .orElseThrow(() -> new ResourceNotFoundException("Question not found with id: " + request.getQuestionId()));

        ExamAnswer answer = examAnswerRepository.findByAttemptIdAndQuestionId(attemptId, request.getQuestionId())
                .orElseGet(() -> {
                    ExamAnswer newAns = new ExamAnswer();
                    newAns.setAttempt(attempt);
                    newAns.setQuestion(question);
                    return newAns;
                });

        answer.setAnswerText(request.getAnswerText());
        if (request.getSelectedOptions() != null) {
            try {
                answer.setSelectedOptions(objectMapper.writeValueAsString(request.getSelectedOptions()));
            } catch (Exception e) {
                answer.setSelectedOptions("[]");
            }
        }
        answer.setIsMarkedForReview(Boolean.TRUE.equals(request.getIsMarkedForReview()));
        answer.setUpdatedBy(studentId);

        examAnswerRepository.save(answer);

        long remainingSeconds = Math.max(0, Duration.between(now, attempt.getExpiresAt()).getSeconds());

        return SaveAnswerResponseDto.builder()
                .questionId(request.getQuestionId())
                .saved(true)
                .remainingSeconds(remainingSeconds)
                .savedAt(now)
                .build();
    }

    @Override
    @Transactional
    public SubmitExamResponseDto submitExam(Long attemptId, Long studentId, boolean isAutoSubmit) {
        ExamAttempt attempt = examAttemptRepository.findById(attemptId)
                .orElseThrow(() -> new ResourceNotFoundException("Exam attempt not found with id: " + attemptId));

        if (!attempt.getStudent().getId().equals(studentId)) {
            throw new AccessDeniedException("You do not have permission to submit this exam attempt");
        }

        if (attempt.getStatus() != AttemptStatus.IN_PROGRESS) {
            throw new ConflictException("Exam attempt has already been submitted (Status: " + attempt.getStatus() + ")");
        }

        return submitExamInternal(attempt, isAutoSubmit);
    }

    private SubmitExamResponseDto submitExamInternal(ExamAttempt attempt, boolean isAutoSubmit) {
        LocalDateTime now = LocalDateTime.now();
        attempt.setSubmittedAt(now);
        attempt.setStatus(isAutoSubmit ? AttemptStatus.AUTO_SUBMITTED : AttemptStatus.SUBMITTED);

        OnlineExam exam = attempt.getOnlineExam();
        List<ExamAnswer> answers = examAnswerRepository.findByAttemptId(attempt.getId());
        Map<Long, ExamAnswer> answerMap = answers.stream()
                .collect(Collectors.toMap(a -> a.getQuestion().getId(), a -> a));

        List<ExamQuestion> examQuestions = exam.getExamQuestions();
        boolean hasSubjectiveQuestions = false;
        BigDecimal totalScore = BigDecimal.ZERO;

        for (ExamQuestion eq : examQuestions) {
            Question q = eq.getQuestion();
            ExamAnswer ans = answerMap.get(q.getId());

            if (q.getQuestionType() == QuestionType.DESCRIPTIVE || q.getQuestionType() == QuestionType.SHORT_ANSWER) {
                hasSubjectiveQuestions = true;
                if (ans != null) {
                    ans.setIsCorrect(null);
                    ans.setMarksAwarded(null);
                    examAnswerRepository.save(ans);
                }
            } else {
                // Auto-evaluate objective questions
                BigDecimal awarded = BigDecimal.ZERO;
                boolean isCorrect = false;

                if (ans != null && ans.getSelectedOptions() != null) {
                    List<String> studentSelected = parseSelectedOptions(ans.getSelectedOptions());
                    if (!studentSelected.isEmpty()) {
                        isCorrect = evaluateObjectiveQuestion(q, studentSelected);
                        if (isCorrect) {
                            awarded = eq.getMarks();
                        }
                    }
                    ans.setIsCorrect(isCorrect);
                    ans.setMarksAwarded(awarded);
                    ans.setEvaluatedAt(now);
                    examAnswerRepository.save(ans);
                }
                totalScore = totalScore.add(awarded);
            }
        }

        attempt.setScore(totalScore);

        BigDecimal maxMarks = exam.getMaxMarks();
        if (maxMarks != null && maxMarks.compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal pct = totalScore.multiply(BigDecimal.valueOf(100))
                    .divide(maxMarks, 2, RoundingMode.HALF_UP);
            attempt.setPercentage(pct);
        } else {
            attempt.setPercentage(BigDecimal.ZERO);
        }

        if (!hasSubjectiveQuestions) {
            // Instant full evaluation!
            attempt.setStatus(AttemptStatus.EVALUATED);
            BigDecimal passingMarks = exam.getPassingMarks() != null ? exam.getPassingMarks() : BigDecimal.ZERO;
            if (totalScore.compareTo(passingMarks) >= 0) {
                attempt.setResult(AttemptResult.PASS);
            } else {
                attempt.setResult(AttemptResult.FAIL);
            }
        } else {
            attempt.setResult(AttemptResult.PENDING);
        }

        examAttemptRepository.save(attempt);

        String action = isAutoSubmit ? "EXAM_AUTO_SUBMITTED" : "EXAM_SUBMITTED";
        auditService.logEvent(attempt.getStudent().getId(), action, "ExamAttempt", attempt.getId().toString(), null, "Submitted exam: " + exam.getExamName(), null);

        int totalQuestions = examQuestions != null ? examQuestions.size() : 0;
        int answeredCount = (int) answers.stream().filter(this::isAnswerProvided).count();
        int unansweredCount = Math.max(0, totalQuestions - answeredCount);

        return SubmitExamResponseDto.builder()
                .attemptId(attempt.getId())
                .examId(exam.getId())
                .examName(exam.getExamName())
                .status(attempt.getStatus())
                .submittedAt(attempt.getSubmittedAt())
                .totalQuestions(totalQuestions)
                .answeredCount(answeredCount)
                .unansweredCount(unansweredCount)
                .score(attempt.getStatus() == AttemptStatus.EVALUATED ? attempt.getScore() : null)
                .percentage(attempt.getStatus() == AttemptStatus.EVALUATED ? attempt.getPercentage() : null)
                .result(attempt.getStatus() == AttemptStatus.EVALUATED ? attempt.getResult() : AttemptResult.PENDING)
                .message(hasSubjectiveQuestions ? "Exam submitted successfully. Descriptive answers are pending evaluation." : "Exam submitted and evaluated successfully.")
                .build();
    }

    private boolean evaluateObjectiveQuestion(Question question, List<String> studentOptions) {
        List<QuestionOption> options = question.getOptions();
        if (options == null || options.isEmpty()) return false;

        Set<String> correctLabels = options.stream()
                .filter(o -> Boolean.TRUE.equals(o.getIsCorrect()))
                .map(QuestionOption::getOptionLabel)
                .collect(Collectors.toSet());

        Set<String> studentSet = new HashSet<>(studentOptions);

        if (question.getQuestionType() == QuestionType.MCQ_SINGLE || question.getQuestionType() == QuestionType.TRUE_FALSE) {
            return studentSet.size() == 1 && correctLabels.equals(studentSet);
        } else if (question.getQuestionType() == QuestionType.MCQ_MULTIPLE) {
            // Full marks only if all correct options are selected and no incorrect option is selected
            return correctLabels.equals(studentSet);
        }
        return false;
    }

    private boolean isAnswerProvided(ExamAnswer a) {
        if (a.getAnswerText() != null && !a.getAnswerText().trim().isEmpty()) return true;
        List<String> opts = parseSelectedOptions(a.getSelectedOptions());
        return !opts.isEmpty();
    }

    private List<String> parseSelectedOptions(String json) {
        if (json == null || json.trim().isEmpty() || "[]".equals(json.trim())) {
            return Collections.emptyList();
        }
        try {
            return objectMapper.readValue(json, new TypeReference<List<String>>() {});
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }

    private StartExamResponseDto buildStartExamResponse(ExamAttempt attempt, OnlineExam exam, LocalDateTime now) {
        long remainingSeconds = Math.max(0, Duration.between(now, attempt.getExpiresAt()).getSeconds());

        List<QuestionStudentDto> questions = new ArrayList<>();
        if (exam.getExamQuestions() != null) {
            for (ExamQuestion eq : exam.getExamQuestions()) {
                Question q = eq.getQuestion();
                List<QuestionOptionStudentDto> options = new ArrayList<>();
                if (q.getOptions() != null) {
                    for (QuestionOption opt : q.getOptions()) {
                        // SECURITY: QuestionOptionStudentDto strictly has NO isCorrect field!
                        options.add(QuestionOptionStudentDto.builder()
                                .id(opt.getId())
                                .optionLabel(opt.getOptionLabel())
                                .optionText(opt.getOptionText())
                                .sortOrder(opt.getSortOrder())
                                .build());
                    }
                }

                // SECURITY: QuestionStudentDto strictly has NO explanation, evaluationGuide, or correct answers!
                questions.add(QuestionStudentDto.builder()
                        .id(q.getId())
                        .sortOrder(eq.getSortOrder())
                        .subject(q.getSubject())
                        .topic(q.getTopic())
                        .questionType(q.getQuestionType())
                        .questionText(q.getQuestionText())
                        .difficulty(q.getDifficulty())
                        .marks(eq.getMarks())
                        .options(options)
                        .build());
            }
        }

        List<ExamAnswer> existingAnswers = examAnswerRepository.findByAttemptId(attempt.getId());
        List<StudentSavedAnswerDto> savedAnswers = existingAnswers.stream()
                .map(a -> StudentSavedAnswerDto.builder()
                        .questionId(a.getQuestion().getId())
                        .answerText(a.getAnswerText())
                        .selectedOptions(parseSelectedOptions(a.getSelectedOptions()))
                        .isMarkedForReview(a.getIsMarkedForReview())
                        .build())
                .collect(Collectors.toList());

        return StartExamResponseDto.builder()
                .attemptId(attempt.getId())
                .examId(exam.getId())
                .examName(exam.getExamName())
                .subject(exam.getSubject())
                .durationMinutes(exam.getDurationMinutes())
                .maxMarks(exam.getMaxMarks())
                .passingMarks(exam.getPassingMarks())
                .startedAt(attempt.getStartedAt())
                .expiresAt(attempt.getExpiresAt())
                .serverTime(now)
                .remainingSeconds(remainingSeconds)
                .status(attempt.getStatus())
                .questions(questions)
                .savedAnswers(savedAnswers)
                .build();
    }
}
