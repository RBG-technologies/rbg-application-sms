package com.rbg.institute.repository;

import com.rbg.institute.entity.StudentFee;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface StudentFeeRepository extends JpaRepository<StudentFee, Long> {
    Optional<StudentFee> findByStudentId(Long studentId);
    boolean existsByStudentId(Long studentId);
}
