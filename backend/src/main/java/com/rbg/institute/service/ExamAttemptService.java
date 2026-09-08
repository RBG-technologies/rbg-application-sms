package com.rbg.institute.service;

import com.rbg.institute.dto.onlineexam.*;

import java.util.List;

public interface ExamAttemptService {

    List<StudentAvailableExamDto> getAvailableExamsForStudent(Long studentId);

    StartExamResponseDto startOrResumeExam(Long examId, Long studentId);

    StartExamResponseDto getAttemptState(Long attemptId, Long studentId);

    SaveAnswerResponseDto saveAnswer(Long attemptId, Long studentId, SaveAnswerRequest request);

    SubmitExamResponseDto submitExam(Long attemptId, Long studentId, boolean isAutoSubmit);
}
