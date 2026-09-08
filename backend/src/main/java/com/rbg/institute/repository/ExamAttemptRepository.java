package com.rbg.institute.repository;

import com.rbg.institute.entity.ExamAttempt;
import com.rbg.institute.enums.AttemptStatus;
import com.rbg.institute.enums.OnlineExamStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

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
}
