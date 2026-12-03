package com.rbg.institute.repository;

import com.rbg.institute.entity.StudentFee;
import com.rbg.institute.enums.FeeStatus;
import com.rbg.institute.enums.FeeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Repository
public interface StudentFeeRepository extends JpaRepository<StudentFee, Long> {

    List<StudentFee> findByStudentIdOrderByCreatedAtDesc(Long studentId);

    Optional<StudentFee> findByStudentIdAndFeeType(Long studentId, FeeType feeType);

    boolean existsByStudentIdAndFeeTypeAndCourseId(Long studentId, FeeType feeType, Long courseId);

    boolean existsByStudentIdAndFeeType(Long studentId, FeeType feeType);

    @Query("SELECT sf FROM StudentFee sf " +
           "JOIN sf.student s " +
           "LEFT JOIN sf.course c " +
           "LEFT JOIN sf.batch b " +
           "WHERE (:search IS NULL OR :search = '' OR " +
           "       LOWER(s.studentCode) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "       LOWER(s.fullName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "       s.phone LIKE CONCAT('%', :search, '%')) " +
           "AND (:courseId IS NULL OR c.id = :courseId) " +
           "AND (:batchId IS NULL OR b.id = :batchId) " +
           "AND (:feeType IS NULL OR sf.feeType = :feeType) " +
           "AND (:status IS NULL OR sf.status = :status)")
    Page<StudentFee> searchFees(
            @Param("search") String search,
            @Param("courseId") Long courseId,
            @Param("batchId") Long batchId,
            @Param("feeType") FeeType feeType,
            @Param("status") FeeStatus status,
            Pageable pageable
    );

    @Query("SELECT COALESCE(SUM(sf.finalAmount), 0) FROM StudentFee sf WHERE sf.status <> 'CANCELLED'")
    BigDecimal getTotalSystemFees();

    @Query("SELECT COALESCE(SUM(sf.paidAmount), 0) FROM StudentFee sf WHERE sf.status <> 'CANCELLED'")
    BigDecimal getTotalSystemCollected();

    @Query("SELECT COALESCE(SUM(sf.balanceAmount), 0) FROM StudentFee sf WHERE sf.status <> 'CANCELLED'")
    BigDecimal getTotalSystemOutstanding();

    @Query("SELECT COALESCE(SUM(sf.balanceAmount), 0) FROM StudentFee sf WHERE sf.status = 'OVERDUE'")
    BigDecimal getTotalSystemOverdue();

    @Query("SELECT sf FROM StudentFee sf WHERE sf.batch.id = :batchId AND sf.status <> 'CANCELLED'")
    List<StudentFee> findByBatchId(@Param("batchId") Long batchId);

    @Query("SELECT sf FROM StudentFee sf WHERE sf.course.id = :courseId AND sf.status <> 'CANCELLED'")
    List<StudentFee> findByCourseId(@Param("courseId") Long courseId);

    @Query("SELECT sf FROM StudentFee sf WHERE sf.feeType = 'JOB_GUARANTEE_FEE' AND sf.status <> 'CANCELLED'")
    List<StudentFee> findAllJobGuaranteeFees();

    @Query("SELECT COALESCE(SUM(sf.finalAmount), 0), " +
            "COALESCE(SUM(sf.paidAmount), 0), " +
            "COALESCE(SUM(sf.balanceAmount), 0), " +
            "COALESCE(SUM(CASE WHEN sf.status = 'OVERDUE' THEN sf.balanceAmount ELSE 0 END), 0) " +
            "FROM StudentFee sf " +
            "WHERE sf.status <> 'CANCELLED' " +
            "AND (:courseId IS NULL OR sf.course.id = :courseId) " +
            "AND (:batchId IS NULL OR sf.batch.id = :batchId)")
    List<Object[]> aggregateFeeKpi(
            @Param("courseId") Long courseId,
            @Param("batchId") Long batchId
    );

    @Query("SELECT sf.id, s.id, s.studentCode, s.fullName, c.courseName, b.batchNumber, " +
            "sf.finalAmount, sf.paidAmount, sf.balanceAmount, sf.dueDate, sf.status " +
            "FROM StudentFee sf JOIN sf.student s LEFT JOIN sf.course c LEFT JOIN sf.batch b " +
            "WHERE sf.status = 'OVERDUE' " +
            "AND (:courseId IS NULL OR c.id = :courseId) " +
            "AND (:batchId IS NULL OR b.id = :batchId) " +
            "ORDER BY sf.dueDate ASC")
    List<Object[]> findOverdueFeeItems(
            @Param("courseId") Long courseId,
            @Param("batchId") Long batchId
    );

    @Query("SELECT sf.student.id, COALESCE(SUM(sf.balanceAmount), 0), COUNT(sf) FROM StudentFee sf WHERE sf.student.id IN :studentIds AND sf.status <> 'CANCELLED' GROUP BY sf.student.id")
    List<Object[]> sumBalanceAmountByStudentIds(@Param("studentIds") List<Long> studentIds);
}
