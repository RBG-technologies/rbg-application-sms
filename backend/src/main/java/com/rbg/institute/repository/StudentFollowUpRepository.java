package com.rbg.institute.repository;

import com.rbg.institute.entity.StudentFollowUp;
import com.rbg.institute.enums.FollowUpStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface StudentFollowUpRepository extends JpaRepository<StudentFollowUp, Long> {

    List<StudentFollowUp> findByStudentIdOrderByDueDateDescCreatedAtDesc(Long studentId);

    @Query("SELECT f FROM StudentFollowUp f WHERE " +
           "(:status IS NULL OR f.status = :status) AND " +
           "(:assignedToId IS NULL OR f.assignedTo.id = :assignedToId) AND " +
           "(:studentId IS NULL OR f.student.id = :studentId) " +
           "ORDER BY f.dueDate ASC, f.createdAt DESC")
    Page<StudentFollowUp> findFollowUps(
            @Param("status") FollowUpStatus status,
            @Param("assignedToId") Long assignedToId,
            @Param("studentId") Long studentId,
            Pageable pageable);

    @Query("SELECT f FROM StudentFollowUp f WHERE f.status = 'PENDING' AND f.dueDate < :today ORDER BY f.dueDate ASC")
    List<StudentFollowUp> findOverdueFollowUps(@Param("today") LocalDate today);

    @Query("SELECT f FROM StudentFollowUp f WHERE f.status = 'PENDING' AND f.dueDate = :today ORDER BY f.createdAt DESC")
    List<StudentFollowUp> findTodayFollowUps(@Param("today") LocalDate today);

    @Query("SELECT f FROM StudentFollowUp f WHERE f.status = 'PENDING' AND f.dueDate > :today ORDER BY f.dueDate ASC")
    List<StudentFollowUp> findUpcomingFollowUps(@Param("today") LocalDate today);

    long countByStatus(FollowUpStatus status);

    @Query("SELECT COUNT(f) FROM StudentFollowUp f WHERE f.status = 'PENDING' AND f.dueDate < :today")
    long countOverdue(@Param("today") LocalDate today);

    @Query("SELECT COUNT(f) FROM StudentFollowUp f WHERE f.status = 'PENDING' AND f.dueDate = :today")
    long countToday(@Param("today") LocalDate today);
}
