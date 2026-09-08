package com.rbg.institute.repository;

import com.rbg.institute.entity.ExamQuestion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ExamQuestionRepository extends JpaRepository<ExamQuestion, Long> {

    List<ExamQuestion> findByOnlineExamIdOrderBySortOrderAsc(Long examId);

    Optional<ExamQuestion> findByOnlineExamIdAndQuestionId(Long examId, Long questionId);

    void deleteByOnlineExamId(Long examId);

    boolean existsByQuestionId(Long questionId);
}
