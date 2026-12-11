package com.rbg.institute.repository;

import com.rbg.institute.entity.Assignment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AssignmentRepository extends JpaRepository<Assignment, Long> {
    List<Assignment> findByBatchId(Long batchId);

    @Query("SELECT a FROM Assignment a JOIN FETCH a.course c JOIN FETCH a.batch b " +
            "WHERE b.id = :batchId AND a.isPublished = true ORDER BY a.dueDate ASC, a.createdAt DESC")
    List<Assignment> findPublishedByBatchId(@Param("batchId") Long batchId);

    @Query("SELECT a FROM Assignment a JOIN FETCH a.course c JOIN FETCH a.batch b " +
            "WHERE (:batchId IS NULL OR b.id = :batchId) ORDER BY a.createdAt DESC")
    List<Assignment> findAllForStaff(@Param("batchId") Long batchId);
}
