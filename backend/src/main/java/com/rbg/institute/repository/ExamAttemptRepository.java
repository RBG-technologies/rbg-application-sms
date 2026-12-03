package com.rbg.institute.repository;

import com.rbg.institute.entity.ExamAttempt;
import com.rbg.institute.enums.AttemptStatus;
import com.rbg.institute.enums.OnlineExamStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Repository
public interface ExamAttemptRepository extends JpaRepository<ExamAttempt, Long> {

    Optional<ExamAttempt> findByOnlineExamIdAndStudentId(Long examId, Long studentId);

    boolean existsByOnlineExamIdAndStudentId(Long examId, Long studentId);

    List<ExamAttempt> findByOnlineExamId(Long examId);

    List<ExamAttempt> findByStudentId(Long studentId);

    long countByOnlineExamIdAndStatus(Long examId, AttemptStatus status);

    long countByOnlineExamId(Long examId);

    @Query("SELECT a FROM ExamAttempt a WHERE a.student.id = :studentId AND a.onlineExam.status = :status ORDER BY a.createdAt DESC")
    List<ExamAttempt> findByStudentIdAndExamStatus(@Param("studentId") Long studentId, @Param("status") OnlineExamStatus status);

    @Query("SELECT a FROM ExamAttempt a WHERE a.student.id = :studentId AND a.onlineExam.status = 'RESULT_PUBLISHED' ORDER BY a.submittedAt DESC")
    List<ExamAttempt> findPublishedResultsByStudentId(@Param("studentId") Long studentId);

    @Query("SELECT AVG(a.percentage), " +
            "SUM(CASE WHEN a.result = 'PASS' THEN 1 ELSE 0 END), " +
            "SUM(CASE WHEN a.result = 'FAIL' THEN 1 ELSE 0 END), " +
            "COUNT(a) " +
            "FROM ExamAttempt a JOIN a.onlineExam e " +
            "WHERE (:courseId IS NULL OR e.course.id = :courseId) " +
            "AND (:batchId IS NULL OR e.batch.id = :batchId) " +
            "AND a.status = 'COMPLETED'")
    List<Object[]> aggregateExamAttemptStats(
            @Param("courseId") Long courseId,
            @Param("batchId") Long batchId
    );

    @Query("SELECT e.id, e.examName, AVG(a.percentage), " +
            "SUM(CASE WHEN a.result = 'PASS' THEN 1 ELSE 0 END), " +
            "SUM(CASE WHEN a.result = 'FAIL' THEN 1 ELSE 0 END), " +
            "COUNT(a) " +
            "FROM ExamAttempt a JOIN a.onlineExam e " +
            "WHERE (:courseId IS NULL OR e.course.id = :courseId) " +
            "AND (:batchId IS NULL OR e.batch.id = :batchId) " +
            "AND a.status = 'COMPLETED' " +
            "GROUP BY e.id, e.examName")
    List<Object[]> aggregatePerExamStats(
            @Param("courseId") Long courseId,
            @Param("batchId") Long batchId
    );

    @Query("SELECT s.id, s.studentCode, s.fullName, e.examName, a.score, a.percentage, a.result " +
            "FROM ExamAttempt a JOIN a.student s JOIN a.onlineExam e " +
            "WHERE (:courseId IS NULL OR e.course.id = :courseId) " +
            "AND (:batchId IS NULL OR e.batch.id = :batchId) " +
            "AND a.status = 'COMPLETED' " +
            "AND (a.result = 'FAIL' OR a.percentage < :passingPercentage) " +
            "ORDER BY a.percentage ASC")
    List<Object[]> findLowExamPerformers(
            @Param("courseId") Long courseId,
            @Param("batchId") Long batchId,
            @Param("passingPercentage") BigDecimal passingPercentage
    );

    @Query("SELECT a FROM ExamAttempt a " +
            "JOIN FETCH a.student s " +
            "JOIN FETCH a.onlineExam e " +
            "LEFT JOIN FETCH s.batch b " +
            "LEFT JOIN FETCH b.course c " +
            "WHERE (:examId IS NULL OR e.id = :examId) " +
            "AND (:courseId IS NULL OR c.id = :courseId OR e.course.id = :courseId) " +
            "AND (:batchId IS NULL OR b.id = :batchId OR e.batch.id = :batchId) " +
            "AND (:result IS NULL OR a.result = :result) " +
            "AND (:search IS NULL OR :search = '' OR " +
            "     LOWER(s.studentCode) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            "     LOWER(s.fullName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            "     LOWER(e.examName) LIKE LOWER(CONCAT('%', :search, '%'))) " +
            "ORDER BY a.createdAt DESC, s.studentCode ASC")
    List<ExamAttempt> searchExamAttempts(
            @Param("examId") Long examId,
            @Param("courseId") Long courseId,
            @Param("batchId") Long batchId,
            @Param("result") com.rbg.institute.enums.AttemptResult result,
            @Param("search") String search
    );

    @Query("SELECT a.student.id, AVG(a.percentage), COUNT(a) FROM ExamAttempt a WHERE a.student.id IN :studentIds AND a.percentage IS NOT NULL GROUP BY a.student.id")
    List<Object[]> averageExamPercentageByStudentIds(@Param("studentIds") List<Long> studentIds);
}
