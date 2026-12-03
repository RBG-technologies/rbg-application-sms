package com.rbg.institute.repository;

import com.rbg.institute.entity.OnlineExam;
import com.rbg.institute.enums.OnlineExamStatus;
import com.rbg.institute.enums.OnlineExamType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface OnlineExamRepository extends JpaRepository<OnlineExam, Long> {

    @Query("SELECT e FROM OnlineExam e JOIN e.course c JOIN e.batch b WHERE " +
            "(:courseId IS NULL OR c.id = :courseId) AND " +
            "(:batchId IS NULL OR b.id = :batchId) AND " +
            "(:examType IS NULL OR e.examType = :examType) AND " +
            "(:status IS NULL OR e.status = :status) AND " +
            "(:search IS NULL OR :search = '' OR " +
            " LOWER(e.examName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            " LOWER(e.subject) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<OnlineExam> searchExams(
            @Param("search") String search,
            @Param("courseId") Long courseId,
            @Param("batchId") Long batchId,
            @Param("examType") OnlineExamType examType,
            @Param("status") OnlineExamStatus status,
            Pageable pageable
    );

    List<OnlineExam> findByBatchIdAndStatusIn(Long batchId, Collection<OnlineExamStatus> statuses);

    List<OnlineExam> findByBatchId(Long batchId);

    @Query("SELECT e.status, COUNT(e) FROM OnlineExam e " +
            "WHERE (:courseId IS NULL OR e.course.id = :courseId) " +
            "AND (:batchId IS NULL OR e.batch.id = :batchId) " +
            "GROUP BY e.status")
    List<Object[]> countExamsGroupedByStatus(
            @Param("courseId") Long courseId,
            @Param("batchId") Long batchId
    );
}
