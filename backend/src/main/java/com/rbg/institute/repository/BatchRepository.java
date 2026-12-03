package com.rbg.institute.repository;

import com.rbg.institute.entity.Batch;
import com.rbg.institute.enums.BatchStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BatchRepository extends JpaRepository<Batch, Long> {

    Optional<Batch> findByBatchNumber(Integer batchNumber);

    boolean existsByBatchNumber(Integer batchNumber);

    boolean existsByBatchNumberAndIdNot(Integer batchNumber, Long id);

    List<Batch> findByCourseId(Long courseId);

    List<Batch> findByCourseIdOrderByBatchNumberAsc(Long courseId);

    long countByCourseId(Long courseId);

    long countByCourseIdAndStatus(Long courseId, BatchStatus status);

    @Query(value = "SELECT b FROM Batch b JOIN FETCH b.course c WHERE " +
            "(:courseId IS NULL OR c.id = :courseId) AND " +
            "(:status IS NULL OR b.status = :status) AND " +
            "(:batchNumber IS NULL OR b.batchNumber = :batchNumber) AND " +
            "(:search IS NULL OR :search = '' OR " +
            " LOWER(b.batchName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            " LOWER(b.trainerName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            " LOWER(c.courseName) LIKE LOWER(CONCAT('%', :search, '%')))",
           countQuery = "SELECT COUNT(b) FROM Batch b JOIN b.course c WHERE " +
            "(:courseId IS NULL OR c.id = :courseId) AND " +
            "(:status IS NULL OR b.status = :status) AND " +
            "(:batchNumber IS NULL OR b.batchNumber = :batchNumber) AND " +
            "(:search IS NULL OR :search = '' OR " +
            " LOWER(b.batchName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            " LOWER(b.trainerName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            " LOWER(c.courseName) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<Batch> searchBatches(
            @Param("courseId") Long courseId,
            @Param("status") BatchStatus status,
            @Param("batchNumber") Integer batchNumber,
            @Param("search") String search,
            Pageable pageable
    );

    @Query("SELECT b.status, COUNT(b) FROM Batch b WHERE (:courseId IS NULL OR b.course.id = :courseId) GROUP BY b.status")
    List<Object[]> countBatchesGroupedByStatus(@Param("courseId") Long courseId);

    @Query("SELECT b.id, b.batchNumber, b.batchName, b.course.courseName, COUNT(s), b.status FROM Batch b " +
            "LEFT JOIN Student s ON s.batch.id = b.id " +
            "WHERE (:courseId IS NULL OR b.course.id = :courseId) " +
            "GROUP BY b.id, b.batchNumber, b.batchName, b.course.courseName, b.status " +
            "ORDER BY b.batchNumber DESC")
    List<Object[]> getBatchSummariesWithStudentCount(@Param("courseId") Long courseId);
}
