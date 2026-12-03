package com.rbg.institute.repository;

import com.rbg.institute.entity.JobGuaranteeEnrollment;
import com.rbg.institute.enums.JobGuaranteeStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface JobGuaranteeEnrollmentRepository extends JpaRepository<JobGuaranteeEnrollment, Long> {

    Optional<JobGuaranteeEnrollment> findByStudentIdAndStatus(Long studentId, JobGuaranteeStatus status);

    boolean existsByStudentIdAndStatus(Long studentId, JobGuaranteeStatus status);

    List<JobGuaranteeEnrollment> findByStudentIdOrderByCreatedAtDesc(Long studentId);

    @Query("SELECT jge FROM JobGuaranteeEnrollment jge " +
            "JOIN FETCH jge.student s " +
            "JOIN FETCH s.batch b " +
            "JOIN FETCH b.course c " +
            "WHERE jge.status = :status " +
            "AND (:courseId IS NULL OR c.id = :courseId) " +
            "AND (:batchId IS NULL OR b.id = :batchId) " +
            "AND (:search IS NULL OR :search = '' OR " +
            " LOWER(s.studentCode) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            " LOWER(s.fullName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            " LOWER(s.phone) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            " CAST(b.batchNumber AS string) LIKE CONCAT('%', :search, '%') OR " +
            " LOWER(c.courseName) LIKE LOWER(CONCAT('%', :search, '%')))")
    List<JobGuaranteeEnrollment> findActiveEnrollments(
            @Param("status") JobGuaranteeStatus status,
            @Param("courseId") Long courseId,
            @Param("batchId") Long batchId,
            @Param("search") String search
    );

    @Query(value = "SELECT jge FROM JobGuaranteeEnrollment jge " +
            "JOIN FETCH jge.student s " +
            "JOIN FETCH s.batch b " +
            "JOIN FETCH b.course c " +
            "WHERE (:status IS NULL OR jge.status = :status) " +
            "AND (:courseId IS NULL OR c.id = :courseId) " +
            "AND (:batchId IS NULL OR b.id = :batchId) " +
            "AND (:search IS NULL OR :search = '' OR " +
            " LOWER(s.studentCode) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            " LOWER(s.fullName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            " LOWER(s.phone) LIKE LOWER(CONCAT('%', :search, '%')))",
           countQuery = "SELECT count(jge) FROM JobGuaranteeEnrollment jge " +
            "JOIN jge.student s " +
            "JOIN s.batch b " +
            "JOIN b.course c " +
            "WHERE (:status IS NULL OR jge.status = :status) " +
            "AND (:courseId IS NULL OR c.id = :courseId) " +
            "AND (:batchId IS NULL OR b.id = :batchId) " +
            "AND (:search IS NULL OR :search = '' OR " +
            " LOWER(s.studentCode) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            " LOWER(s.fullName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            " LOWER(s.phone) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<JobGuaranteeEnrollment> searchEnrollments(
            @Param("status") JobGuaranteeStatus status,
            @Param("courseId") Long courseId,
            @Param("batchId") Long batchId,
            @Param("search") String search,
            Pageable pageable
    );

    @Query("SELECT jge.student.id FROM JobGuaranteeEnrollment jge WHERE jge.student.id IN :studentIds AND jge.status = 'ACTIVE'")
    List<Long> findActiveJobGuaranteeStudentIds(@Param("studentIds") List<Long> studentIds);
}
