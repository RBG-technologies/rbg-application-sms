package com.rbg.institute.repository;

import com.rbg.institute.entity.Question;
import com.rbg.institute.enums.QuestionDifficulty;
import com.rbg.institute.enums.QuestionStatus;
import com.rbg.institute.enums.QuestionType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface QuestionRepository extends JpaRepository<Question, Long> {

    @Query("SELECT q FROM Question q JOIN q.course c WHERE " +
            "(:courseId IS NULL OR c.id = :courseId) AND " +
            "(:subject IS NULL OR :subject = '' OR LOWER(q.subject) = LOWER(:subject)) AND " +
            "(:topic IS NULL OR :topic = '' OR LOWER(q.topic) = LOWER(:topic)) AND " +
            "(:questionType IS NULL OR q.questionType = :questionType) AND " +
            "(:difficulty IS NULL OR q.difficulty = :difficulty) AND " +
            "(:status IS NULL OR q.status = :status) AND " +
            "(:search IS NULL OR :search = '' OR " +
            " LOWER(q.questionText) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            " LOWER(q.subject) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            " LOWER(q.topic) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<Question> searchQuestions(
            @Param("search") String search,
            @Param("courseId") Long courseId,
            @Param("subject") String subject,
            @Param("topic") String topic,
            @Param("questionType") QuestionType questionType,
            @Param("difficulty") QuestionDifficulty difficulty,
            @Param("status") QuestionStatus status,
            Pageable pageable
    );

    List<Question> findByCourseIdAndStatus(Long courseId, QuestionStatus status);

    @Query("SELECT DISTINCT q.subject FROM Question q WHERE q.course.id = :courseId")
    List<String> findDistinctSubjectsByCourseId(@Param("courseId") Long courseId);

    @Query("SELECT DISTINCT q.topic FROM Question q WHERE q.course.id = :courseId AND LOWER(q.subject) = LOWER(:subject)")
    List<String> findDistinctTopicsByCourseIdAndSubject(@Param("courseId") Long courseId, @Param("subject") String subject);
}
