package com.rbg.institute.repository;

import com.rbg.institute.entity.Payment;
import com.rbg.institute.enums.PaymentMethod;
import com.rbg.institute.enums.PaymentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, Long> {

    List<Payment> findByStudentFeeId(Long studentFeeId);

    List<Payment> findByStudentFeeIdAndStatus(Long studentFeeId, PaymentStatus status);

    List<Payment> findByStudentIdOrderByPaymentDateDescIdDesc(Long studentId);

    Optional<Payment> findByReceiptNumber(String receiptNumber);

    boolean existsByReceiptNumber(String receiptNumber);

    @Query(value = "SELECT p FROM Payment p " +
           "JOIN FETCH p.student s " +
           "JOIN FETCH p.studentFee sf " +
           "LEFT JOIN FETCH sf.course c " +
           "LEFT JOIN FETCH sf.batch b " +
           "WHERE (:search IS NULL OR :search = '' OR " +
           "       LOWER(p.receiptNumber) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "       LOWER(s.studentCode) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "       LOWER(s.fullName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "       LOWER(p.transactionReference) LIKE LOWER(CONCAT('%', :search, '%'))) " +
           "AND (:courseId IS NULL OR c.id = :courseId) " +
           "AND (:batchId IS NULL OR b.id = :batchId) " +
           "AND (:method IS NULL OR p.paymentMethod = :method) " +
           "AND (:status IS NULL OR p.status = :status) " +
           "AND (:startDate IS NULL OR p.paymentDate >= :startDate) " +
           "AND (:endDate IS NULL OR p.paymentDate <= :endDate)",
           countQuery = "SELECT COUNT(p) FROM Payment p " +
           "JOIN p.student s " +
           "JOIN p.studentFee sf " +
           "LEFT JOIN sf.course c " +
           "LEFT JOIN sf.batch b " +
           "WHERE (:search IS NULL OR :search = '' OR " +
           "       LOWER(p.receiptNumber) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "       LOWER(s.studentCode) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "       LOWER(s.fullName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "       LOWER(p.transactionReference) LIKE LOWER(CONCAT('%', :search, '%'))) " +
           "AND (:courseId IS NULL OR c.id = :courseId) " +
           "AND (:batchId IS NULL OR b.id = :batchId) " +
           "AND (:method IS NULL OR p.paymentMethod = :method) " +
           "AND (:status IS NULL OR p.status = :status) " +
           "AND (:startDate IS NULL OR p.paymentDate >= :startDate) " +
           "AND (:endDate IS NULL OR p.paymentDate <= :endDate)")
    Page<Payment> searchPayments(
            @Param("search") String search,
            @Param("courseId") Long courseId,
            @Param("batchId") Long batchId,
            @Param("method") PaymentMethod method,
            @Param("status") PaymentStatus status,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            Pageable pageable
    );

    @Query("SELECT YEAR(p.paymentDate), MONTH(p.paymentDate), SUM(p.amount) " +
            "FROM Payment p JOIN p.studentFee sf LEFT JOIN sf.course c LEFT JOIN sf.batch b " +
            "WHERE p.status = 'SUCCESS' " +
            "AND (:courseId IS NULL OR c.id = :courseId) " +
            "AND (:batchId IS NULL OR b.id = :batchId) " +
            "AND (:startDate IS NULL OR p.paymentDate >= :startDate) " +
            "AND (:endDate IS NULL OR p.paymentDate <= :endDate) " +
            "GROUP BY YEAR(p.paymentDate), MONTH(p.paymentDate) " +
            "ORDER BY YEAR(p.paymentDate) ASC, MONTH(p.paymentDate) ASC")
    List<Object[]> aggregateMonthlyCollections(
            @Param("courseId") Long courseId,
            @Param("batchId") Long batchId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );
}
