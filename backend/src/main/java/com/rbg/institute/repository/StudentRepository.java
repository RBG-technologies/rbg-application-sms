package com.rbg.institute.repository;

import com.rbg.institute.entity.Student;
import com.rbg.institute.enums.StudentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface StudentRepository extends JpaRepository<Student, Long> {

    Optional<Student> findByStudentCode(String studentCode);

    Optional<Student> findByEmail(String email);

    Optional<Student> findByPhone(String phone);

    Optional<Student> findByUserId(Long userId);

    boolean existsByStudentCode(String studentCode);

    boolean existsByPhone(String phone);

    boolean existsByPhoneAndIdNot(String phone, Long id);

    boolean existsByEmail(String email);

    boolean existsByEmailAndIdNot(String email, Long id);

    Page<Student> findByBatchId(Long batchId, Pageable pageable);

    java.util.List<Student> findByBatchId(Long batchId);

    java.util.List<Student> findByBatchIdAndStatus(Long batchId, StudentStatus status);

    long countByBatchId(Long batchId);

    @Query(value = "SELECT s FROM Student s JOIN FETCH s.batch b JOIN FETCH b.course c WHERE " +
            "(:batchId IS NULL OR b.id = :batchId) AND " +
            "(:courseId IS NULL OR c.id = :courseId) AND " +
            "(:status IS NULL OR s.status = :status) AND " +
            "(:jobGuarantee IS NULL OR s.jobGuarantee = :jobGuarantee) AND " +
            "(:passedOutYear IS NULL OR s.passedOutYear = :passedOutYear) AND " +
            "(:search IS NULL OR :search = '' OR " +
            " LOWER(s.studentCode) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            " LOWER(s.fullName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            " LOWER(s.phone) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            " LOWER(s.email) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            " LOWER(s.collegeName) LIKE LOWER(CONCAT('%', :search, '%')))",
           countQuery = "SELECT COUNT(s) FROM Student s JOIN s.batch b JOIN b.course c WHERE " +
            "(:batchId IS NULL OR b.id = :batchId) AND " +
            "(:courseId IS NULL OR c.id = :courseId) AND " +
            "(:status IS NULL OR s.status = :status) AND " +
            "(:jobGuarantee IS NULL OR s.jobGuarantee = :jobGuarantee) AND " +
            "(:passedOutYear IS NULL OR s.passedOutYear = :passedOutYear) AND " +
            "(:search IS NULL OR :search = '' OR " +
            " LOWER(s.studentCode) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            " LOWER(s.fullName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            " LOWER(s.phone) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            " LOWER(s.email) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            " LOWER(s.collegeName) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<Student> searchStudents(
            @Param("search") String search,
            @Param("batchId") Long batchId,
            @Param("courseId") Long courseId,
            @Param("status") StudentStatus status,
            @Param("jobGuarantee") Boolean jobGuarantee,
            @Param("passedOutYear") Integer passedOutYear,
            Pageable pageable
    );

    @Query("SELECT s.status, COUNT(s) FROM Student s JOIN s.batch b JOIN b.course c WHERE " +
            "(:courseId IS NULL OR c.id = :courseId) AND " +
            "(:batchId IS NULL OR b.id = :batchId) AND " +
            "(:status IS NULL OR s.status = :status) AND " +
            "(:jobGuarantee IS NULL OR s.jobGuarantee = :jobGuarantee) " +
            "GROUP BY s.status")
    java.util.List<Object[]> countStudentsGroupedByStatus(
            @Param("courseId") Long courseId,
            @Param("batchId") Long batchId,
            @Param("status") StudentStatus status,
            @Param("jobGuarantee") Boolean jobGuarantee
    );

    @Query("SELECT c.id, c.courseName, COUNT(s) FROM Course c " +
            "LEFT JOIN Batch b ON b.course.id = c.id " +
            "LEFT JOIN Student s ON s.batch.id = b.id " +
            "GROUP BY c.id, c.courseName ORDER BY COUNT(s) DESC")
    java.util.List<Object[]> countStudentsByCourse();

    @Query("SELECT s.status, COUNT(s) FROM Student s WHERE s.jobGuarantee = true GROUP BY s.status")
    java.util.List<Object[]> countJobGuaranteeStudentsByStatus();

    @Query("SELECT c.courseName, COUNT(s) FROM Student s JOIN s.batch b JOIN b.course c WHERE s.jobGuarantee = true GROUP BY c.courseName ORDER BY COUNT(s) DESC")
    java.util.List<Object[]> countJobGuaranteeStudentsByCourse();
}
