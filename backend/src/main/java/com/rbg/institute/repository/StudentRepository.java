package com.rbg.institute.repository;

import com.rbg.institute.entity.Student;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface StudentRepository extends JpaRepository<Student, Long> {
    Optional<Student> findByStudentCode(String studentCode);
    boolean existsByStudentCode(String studentCode);
    boolean existsByPhone(String phone);
    boolean existsByEmail(String email);
    Page<Student> findByBatchId(Long batchId, Pageable pageable);
}
