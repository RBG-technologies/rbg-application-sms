package com.rbg.institute.repository;

import com.rbg.institute.entity.Certificate;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CertificateRepository extends JpaRepository<Certificate, Long> {

    Optional<Certificate> findByCertificateNumber(String certificateNumber);

    List<Certificate> findByStudentIdOrderByCreatedAtDesc(Long studentId);

    Optional<Certificate> findTopByStudentIdAndCourseIdOrderByCreatedAtDesc(Long studentId, Long courseId);

    boolean existsByCertificateNumber(String certificateNumber);

    @Query("SELECT COUNT(c) FROM Certificate c WHERE c.certificateNumber LIKE CONCAT('CERT-RBG-', :year, '-%')")
    long countByYear(@Param("year") int year);
}
