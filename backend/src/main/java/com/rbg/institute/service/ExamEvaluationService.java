package com.rbg.institute.service;

import com.rbg.institute.dto.onlineexam.*;

public interface ExamEvaluationService {

    ExamResultsSummaryDto getExamResultsSummary(Long examId);

    AttemptEvaluationDetailsDto getAttemptForEvaluation(Long attemptId);

    AttemptEvaluationDetailsDto evaluateDescriptiveAnswer(EvaluateDescriptiveRequest request, Long trainerUserId);

    void publishResults(Long examId, Long trainerUserId);

    StudentExamDetailResultDto getStudentPublishedResult(Long attemptId, Long studentId);

    Student360ExamPerformanceDto getStudent360ExamPerformance(Long studentId);
}
