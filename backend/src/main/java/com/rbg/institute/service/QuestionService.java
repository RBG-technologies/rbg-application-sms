package com.rbg.institute.service;

import com.rbg.institute.dto.question.CreateQuestionRequest;
import com.rbg.institute.dto.question.QuestionDto;
import com.rbg.institute.dto.question.UpdateQuestionRequest;
import com.rbg.institute.enums.QuestionDifficulty;
import com.rbg.institute.enums.QuestionStatus;
import com.rbg.institute.enums.QuestionType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface QuestionService {

    Page<QuestionDto> searchQuestions(
            String search,
            Long courseId,
            String subject,
            String topic,
            QuestionType questionType,
            QuestionDifficulty difficulty,
            QuestionStatus status,
            Pageable pageable
    );

    QuestionDto getQuestionById(Long id);

    QuestionDto createQuestion(CreateQuestionRequest request, Long userId);

    QuestionDto updateQuestion(Long id, UpdateQuestionRequest request, Long userId);

    void deactivateQuestion(Long id, Long userId);

    List<String> getSubjectsByCourse(Long courseId);

    List<String> getTopicsByCourseAndSubject(Long courseId, String subject);
}
