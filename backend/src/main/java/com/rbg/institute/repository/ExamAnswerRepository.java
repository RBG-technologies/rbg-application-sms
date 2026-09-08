package com.rbg.institute.repository;

import com.rbg.institute.entity.ExamAnswer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ExamAnswerRepository extends JpaRepository<ExamAnswer, Long> {

    Optional<ExamAnswer> findByAttemptIdAndQuestionId(Long attemptId, Long questionId);

    List<ExamAnswer> findByAttemptId(Long attemptId);
}
