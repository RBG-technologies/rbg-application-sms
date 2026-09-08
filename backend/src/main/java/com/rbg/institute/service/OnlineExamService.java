package com.rbg.institute.service;

import com.rbg.institute.dto.onlineexam.*;
import com.rbg.institute.enums.OnlineExamStatus;
import com.rbg.institute.enums.OnlineExamType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface OnlineExamService {

    Page<OnlineExamSummaryDto> searchExams(
            String search,
            Long courseId,
            Long batchId,
            OnlineExamType examType,
            OnlineExamStatus status,
            Pageable pageable
    );

    OnlineExamDto getExamById(Long id);

    OnlineExamDto createExam(CreateOnlineExamRequest request, Long userId);

    OnlineExamDto updateExam(Long id, UpdateOnlineExamRequest request, Long userId);

    OnlineExamDto selectQuestions(Long id, SelectQuestionsRequest request, Long userId);

    OnlineExamDto publishExam(Long id, Long userId);

    OnlineExamDto closeExam(Long id, Long userId);

    OnlineExamDto cancelExam(Long id, Long userId);

    OnlineExamDto getExamPreview(Long id);

    OnlineExamSummaryDto getExamMonitoring(Long id);
}
