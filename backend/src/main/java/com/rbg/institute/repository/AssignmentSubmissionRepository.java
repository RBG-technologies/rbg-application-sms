package com.rbg.institute.repository;

import com.rbg.institute.entity.AssignmentSubmission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AssignmentSubmissionRepository extends JpaRepository<AssignmentSubmission, Long> {
    Optional<AssignmentSubmission> findByAssignmentIdAndStudentId(Long assignmentId, Long studentId);
    boolean existsByAssignmentIdAndStudentId(Long assignmentId, Long studentId);
    List<AssignmentSubmission> findByStudentId(Long studentId);

    @Query("SELECT s FROM AssignmentSubmission s JOIN FETCH s.student st WHERE s.assignment.id = :assignmentId ORDER BY s.updatedAt DESC")
    List<AssignmentSubmission> findByAssignmentIdWithStudent(@Param("assignmentId") Long assignmentId);
}
