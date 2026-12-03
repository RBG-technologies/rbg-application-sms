package com.rbg.institute.service.impl;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.rbg.institute.dto.onlineexam.*;
import com.rbg.institute.entity.*;
import com.rbg.institute.enums.AttemptResult;
import com.rbg.institute.enums.AttemptStatus;
import com.rbg.institute.enums.OnlineExamStatus;
import com.rbg.institute.enums.QuestionType;
import com.rbg.institute.enums.StudentStatus;
import com.rbg.institute.exception.ConflictException;
import com.rbg.institute.exception.ResourceNotFoundException;
import com.rbg.institute.repository.*;
import com.rbg.institute.service.AuditService;
import com.rbg.institute.service.ExamEvaluationService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import lombok.extern.slf4j.Slf4j;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ExamEvaluationServiceImpl implements ExamEvaluationService {

    private final OnlineExamRepository onlineExamRepository;
    private final ExamAttemptRepository examAttemptRepository;
    private final ExamAnswerRepository examAnswerRepository;
    private final DescriptiveEvaluationRepository descriptiveEvaluationRepository;
    private final StudentRepository studentRepository;
    private final UserRepository userRepository;
    private final AuditService auditService;
    private final ObjectMapper objectMapper;
    private final com.rbg.institute.service.NotificationService notificationService;

    @Override
    @Transactional(readOnly = true)
    public ExamResultsSummaryDto getExamResultsSummary(Long examId) {
        OnlineExam exam = onlineExamRepository.findById(examId)
                .orElseThrow(() -> new ResourceNotFoundException("Exam not found with id: " + examId));

        List<Student> batchStudents = studentRepository.findByBatchIdAndStatus(exam.getBatch().getId(), StudentStatus.ACTIVE);
        List<ExamAttempt> attempts = examAttemptRepository.findByOnlineExamId(examId);

        Map<Long, ExamAttempt> attemptByStudentId = attempts.stream()
                .collect(Collectors.toMap(a -> a.getStudent().getId(), a -> a));

        List<StudentSubmissionResultDto> studentResults = new ArrayList<>();
        long attemptedCount = 0;
        long inProgressCount = 0;
        long submittedCount = 0;
        long passedCount = 0;
        long failedCount = 0;
        BigDecimal totalScoreSum = BigDecimal.ZERO;
        BigDecimal highestScore = null;
        BigDecimal lowestScore = null;
        long evaluatedScoresCount = 0;

        for (Student student : batchStudents) {
            ExamAttempt attempt = attemptByStudentId.get(student.getId());
            StudentSubmissionResultDto.StudentSubmissionResultDtoBuilder builder = StudentSubmissionResultDto.builder()
                    .studentId(student.getId())
                    .studentCode(student.getStudentCode())
                    .studentName(student.getFullName())
                    .maxMarks(exam.getMaxMarks());

            if (attempt != null) {
                attemptedCount++;
                builder.attemptId(attempt.getId())
                        .status(attempt.getStatus())
                        .startedAt(attempt.getStartedAt())
                        .submittedAt(attempt.getSubmittedAt())
                        .score(attempt.getScore())
                        .percentage(attempt.getPercentage())
                        .result(attempt.getResult());

                if (attempt.getStatus() == AttemptStatus.IN_PROGRESS) {
                    inProgressCount++;
                } else if (attempt.getStatus() == AttemptStatus.SUBMITTED || attempt.getStatus() == AttemptStatus.AUTO_SUBMITTED) {
                    submittedCount++;
                    builder.needsEvaluation(hasPendingDescriptiveAnswers(attempt.getId()));
                } else if (attempt.getStatus() == AttemptStatus.EVALUATED) {
                    submittedCount++;
                    builder.needsEvaluation(false);
                    if (attempt.getResult() == AttemptResult.PASS) {
                        passedCount++;
                    } else if (attempt.getResult() == AttemptResult.FAIL) {
                        failedCount++;
                    }

                    if (attempt.getScore() != null) {
                        evaluatedScoresCount++;
                        totalScoreSum = totalScoreSum.add(attempt.getScore());
                        if (highestScore == null || attempt.getScore().compareTo(highestScore) > 0) {
                            highestScore = attempt.getScore();
                        }
                        if (lowestScore == null || attempt.getScore().compareTo(lowestScore) < 0) {
                            lowestScore = attempt.getScore();
                        }
                    }
                }
            } else {
                builder.needsEvaluation(false);
            }

            studentResults.add(builder.build());
        }

        BigDecimal averagePercentage = BigDecimal.ZERO;
        if (evaluatedScoresCount > 0 && exam.getMaxMarks() != null && exam.getMaxMarks().compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal avgScore = totalScoreSum.divide(BigDecimal.valueOf(evaluatedScoresCount), 2, RoundingMode.HALF_UP);
            averagePercentage = avgScore.multiply(BigDecimal.valueOf(100)).divide(exam.getMaxMarks(), 2, RoundingMode.HALF_UP);
        }

        long totalStudents = batchStudents.size();
        long notAttemptedCount = Math.max(0, totalStudents - attemptedCount);

        return ExamResultsSummaryDto.builder()
                .examId(exam.getId())
                .examName(exam.getExamName())
                .courseName(exam.getCourse().getCourseName())
                .batchNumber(exam.getBatch().getBatchNumber() != null ? String.valueOf(exam.getBatch().getBatchNumber()) : null)
                .subject(exam.getSubject())
                .maxMarks(exam.getMaxMarks())
                .passingMarks(exam.getPassingMarks())
                .status(exam.getStatus())
                .totalStudents(totalStudents)
                .attemptedCount(attemptedCount)
                .notAttemptedCount(notAttemptedCount)
                .inProgressCount(inProgressCount)
                .submittedCount(submittedCount)
                .passedCount(passedCount)
                .failedCount(failedCount)
                .averagePercentage(averagePercentage)
                .highestScore(highestScore != null ? highestScore : BigDecimal.ZERO)
                .lowestScore(lowestScore != null ? lowestScore : BigDecimal.ZERO)
                .studentResults(studentResults)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public AttemptEvaluationDetailsDto getAttemptForEvaluation(Long attemptId) {
        ExamAttempt attempt = examAttemptRepository.findById(attemptId)
                .orElseThrow(() -> new ResourceNotFoundException("Attempt not found with id: " + attemptId));

        OnlineExam exam = attempt.getOnlineExam();
        List<ExamAnswer> answers = examAnswerRepository.findByAttemptId(attemptId);

        List<DescriptiveAnswerEvaluationItemDto> descriptiveItems = new ArrayList<>();
        for (ExamAnswer ans : answers) {
            Question q = ans.getQuestion();
            if (q.getQuestionType() == QuestionType.DESCRIPTIVE || q.getQuestionType() == QuestionType.SHORT_ANSWER) {
                DescriptiveEvaluation eval = ans.getDescriptiveEvaluation();
                descriptiveItems.add(DescriptiveAnswerEvaluationItemDto.builder()
                        .answerId(ans.getId())
                        .questionId(q.getId())
                        .questionText(q.getQuestionText())
                        .questionType(q.getQuestionType())
                        .maxMarks(q.getMarks())
                        .evaluationGuide(q.getEvaluationGuide())
                        .studentAnswerText(ans.getAnswerText())
                        .marksAwarded(ans.getMarksAwarded())
                        .feedback(eval != null ? eval.getFeedback() : null)
                        .evaluatorName(eval != null && eval.getEvaluator() != null ? eval.getEvaluator().getFullName() : null)
                        .evaluatedAt(eval != null ? eval.getEvaluatedAt() : null)
                        .isEvaluated(ans.getMarksAwarded() != null)
                        .build());
            }
        }

        return AttemptEvaluationDetailsDto.builder()
                .attemptId(attempt.getId())
                .examId(exam.getId())
                .examName(exam.getExamName())
                .studentId(attempt.getStudent().getId())
                .studentCode(attempt.getStudent().getStudentCode())
                .studentName(attempt.getStudent().getFullName())
                .status(attempt.getStatus())
                .score(attempt.getScore())
                .maxMarks(exam.getMaxMarks())
                .percentage(attempt.getPercentage())
                .result(attempt.getResult())
                .submittedAt(attempt.getSubmittedAt())
                .descriptiveAnswers(descriptiveItems)
                .build();
    }

    @Override
    @Transactional
    public AttemptEvaluationDetailsDto evaluateDescriptiveAnswer(EvaluateDescriptiveRequest request, Long trainerUserId) {
        ExamAnswer answer = examAnswerRepository.findById(request.getAnswerId())
                .orElseThrow(() -> new ResourceNotFoundException("Exam answer not found with id: " + request.getAnswerId()));

        ExamAttempt attempt = answer.getAttempt();
        Question question = answer.getQuestion();
        User evaluator = userRepository.findById(trainerUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Evaluator user not found with id: " + trainerUserId));

        if (request.getMarksAwarded().compareTo(question.getMarks()) > 0) {
            throw new IllegalArgumentException("Awarded marks (" + request.getMarksAwarded() + ") cannot exceed maximum question marks (" + question.getMarks() + ")");
        }

        LocalDateTime now = LocalDateTime.now();
        answer.setMarksAwarded(request.getMarksAwarded());
        answer.setIsCorrect(request.getMarksAwarded().compareTo(BigDecimal.ZERO) > 0);
        answer.setEvaluatedAt(now);

        DescriptiveEvaluation eval = answer.getDescriptiveEvaluation();
        if (eval == null) {
            eval = new DescriptiveEvaluation();
            eval.setAnswer(answer);
        }
        eval.setEvaluator(evaluator);
        eval.setMarksAwarded(request.getMarksAwarded());
        eval.setFeedback(request.getFeedback());
        eval.setEvaluatedAt(now);
        eval.setCreatedBy(trainerUserId);
        eval.setUpdatedBy(trainerUserId);

        descriptiveEvaluationRepository.save(eval);
        answer.setDescriptiveEvaluation(eval);
        examAnswerRepository.save(answer);

        // Recalculate attempt overall score
        recalculateAttemptScore(attempt);

        auditService.logEvent(trainerUserId, "DESCRIPTIVE_ANSWER_EVALUATED", "ExamAnswer", answer.getId().toString(), null, "Awarded: " + request.getMarksAwarded() + "/" + question.getMarks(), null);

        return getAttemptForEvaluation(attempt.getId());
    }

    @Override
    @Transactional
    public void publishResults(Long examId, Long trainerUserId) {
        OnlineExam exam = onlineExamRepository.findById(examId)
                .orElseThrow(() -> new ResourceNotFoundException("Exam not found with id: " + examId));

        exam.setStatus(OnlineExamStatus.RESULT_PUBLISHED);
        exam.setUpdatedBy(trainerUserId);
        onlineExamRepository.save(exam);

        auditService.logEvent(trainerUserId, "RESULT_PUBLISHED", "OnlineExam", examId.toString(), null, "Results published for: " + exam.getExamName(), null);

        try {
            notificationService.notifyResultsPublished(examId);
        } catch (Exception e) {
            log.warn("Fail-safe: Failed to trigger notification for published results on exam {}: {}", examId, e.getMessage());
        }
    }

    @Override
    @Transactional(readOnly = true)
    public StudentExamDetailResultDto getStudentPublishedResult(Long attemptId, Long studentId) {
        ExamAttempt attempt = examAttemptRepository.findById(attemptId)
                .orElseThrow(() -> new ResourceNotFoundException("Attempt not found with id: " + attemptId));

        if (!attempt.getStudent().getId().equals(studentId)) {
            throw new AccessDeniedException("You do not have permission to view this result");
        }

        OnlineExam exam = attempt.getOnlineExam();
        boolean isPublished = exam.getStatus() == OnlineExamStatus.RESULT_PUBLISHED;

        if (!isPublished) {
            return StudentExamDetailResultDto.builder()
                    .attemptId(attempt.getId())
                    .examId(exam.getId())
                    .examName(exam.getExamName())
                    .subject(exam.getSubject())
                    .studentName(attempt.getStudent().getFullName())
                    .studentCode(attempt.getStudent().getStudentCode())
                    .status(attempt.getStatus())
                    .isResultPublished(false)
                    .build();
        }

        List<ExamAnswer> answers = examAnswerRepository.findByAttemptId(attemptId);
        Map<Long, ExamAnswer> answerMap = answers.stream()
                .collect(Collectors.toMap(a -> a.getQuestion().getId(), a -> a));

        List<StudentQuestionResultDto> questionsList = new ArrayList<>();
        int qNum = 1;

        if (exam.getExamQuestions() != null) {
            for (ExamQuestion eq : exam.getExamQuestions()) {
                Question q = eq.getQuestion();
                ExamAnswer ans = answerMap.get(q.getId());

                String studentAns = ans != null ? ans.getAnswerText() : null;
                List<String> studentOpts = ans != null ? parseSelectedOptions(ans.getSelectedOptions()) : Collections.emptyList();
                String feedback = (ans != null && ans.getDescriptiveEvaluation() != null) ? ans.getDescriptiveEvaluation().getFeedback() : null;

                questionsList.add(StudentQuestionResultDto.builder()
                        .questionId(q.getId())
                        .questionNumber(qNum++)
                        .questionText(q.getQuestionText())
                        .questionType(q.getQuestionType())
                        .maxMarks(eq.getMarks())
                        .marksAwarded(ans != null ? ans.getMarksAwarded() : BigDecimal.ZERO)
                        .isCorrect(ans != null ? ans.getIsCorrect() : false)
                        .studentAnswer(studentAns)
                        .studentSelectedOptions(studentOpts)
                        .explanation(q.getExplanation())
                        .feedback(feedback)
                        .build());
            }
        }

        return StudentExamDetailResultDto.builder()
                .attemptId(attempt.getId())
                .examId(exam.getId())
                .examName(exam.getExamName())
                .subject(exam.getSubject())
                .studentName(attempt.getStudent().getFullName())
                .studentCode(attempt.getStudent().getStudentCode())
                .maxMarks(exam.getMaxMarks())
                .score(attempt.getScore())
                .percentage(attempt.getPercentage())
                .result(attempt.getResult())
                .status(attempt.getStatus())
                .submittedAt(attempt.getSubmittedAt())
                .isResultPublished(true)
                .questions(questionsList)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public Student360ExamPerformanceDto getStudent360ExamPerformance(Long studentId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + studentId));

        List<ExamAttempt> attempts = examAttemptRepository.findByStudentId(studentId);

        List<Student360ExamPerformanceDto.Student360ExamRecordDto> records = new ArrayList<>();
        BigDecimal totalPercentageSum = BigDecimal.ZERO;
        int totalExams = 0;
        int passedCount = 0;
        int failedCount = 0;

        for (ExamAttempt attempt : attempts) {
            OnlineExam exam = attempt.getOnlineExam();
            boolean isPublished = exam.getStatus() == OnlineExamStatus.RESULT_PUBLISHED;

            Student360ExamPerformanceDto.Student360ExamRecordDto record = Student360ExamPerformanceDto.Student360ExamRecordDto.builder()
                    .examId(exam.getId())
                    .examName(exam.getExamName())
                    .subject(exam.getSubject())
                    .examDate(exam.getExamDate())
                    .maxMarks(exam.getMaxMarks())
                    .marksObtained(attempt.getScore())
                    .percentage(attempt.getPercentage())
                    .result(attempt.getResult())
                    .isPublished(isPublished)
                    .build();

            records.add(record);

            if (attempt.getStatus() == AttemptStatus.EVALUATED && attempt.getPercentage() != null) {
                totalExams++;
                totalPercentageSum = totalPercentageSum.add(attempt.getPercentage());
                if (attempt.getResult() == AttemptResult.PASS) {
                    passedCount++;
                } else if (attempt.getResult() == AttemptResult.FAIL) {
                    failedCount++;
                }
            }
        }

        BigDecimal averagePercentage = totalExams > 0
                ? totalPercentageSum.divide(BigDecimal.valueOf(totalExams), 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        return Student360ExamPerformanceDto.builder()
                .studentId(student.getId())
                .studentCode(student.getStudentCode())
                .studentName(student.getFullName())
                .averagePercentage(averagePercentage)
                .totalExams(records.size())
                .passedExams(passedCount)
                .failedExams(failedCount)
                .records(records)
                .build();
    }

    private boolean hasPendingDescriptiveAnswers(Long attemptId) {
        List<ExamAnswer> answers = examAnswerRepository.findByAttemptId(attemptId);
        return answers.stream().anyMatch(a ->
                (a.getQuestion().getQuestionType() == QuestionType.DESCRIPTIVE ||
                        a.getQuestion().getQuestionType() == QuestionType.SHORT_ANSWER) &&
                        a.getMarksAwarded() == null
        );
    }

    private void recalculateAttemptScore(ExamAttempt attempt) {
        List<ExamAnswer> answers = examAnswerRepository.findByAttemptId(attempt.getId());
        BigDecimal totalScore = BigDecimal.ZERO;
        boolean allEvaluated = true;

        for (ExamAnswer a : answers) {
            if (a.getMarksAwarded() != null) {
                totalScore = totalScore.add(a.getMarksAwarded());
            } else {
                allEvaluated = false;
            }
        }

        attempt.setScore(totalScore);

        OnlineExam exam = attempt.getOnlineExam();
        if (exam.getMaxMarks() != null && exam.getMaxMarks().compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal pct = totalScore.multiply(BigDecimal.valueOf(100))
                    .divide(exam.getMaxMarks(), 2, RoundingMode.HALF_UP);
            attempt.setPercentage(pct);
        }

        if (allEvaluated) {
            attempt.setStatus(AttemptStatus.EVALUATED);
            BigDecimal passingMarks = exam.getPassingMarks() != null ? exam.getPassingMarks() : BigDecimal.ZERO;
            if (totalScore.compareTo(passingMarks) >= 0) {
                attempt.setResult(AttemptResult.PASS);
            } else {
                attempt.setResult(AttemptResult.FAIL);
            }
        }

        examAttemptRepository.save(attempt);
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
}
