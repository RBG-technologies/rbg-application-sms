package com.rbg.institute.repository;

import com.rbg.institute.entity.CodingResult;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CodingResultRepository extends JpaRepository<CodingResult, Long> {
    Optional<CodingResult> findByCodingTestIdAndStudentId(Long codingTestId, Long studentId);
    boolean existsByCodingTestIdAndStudentId(Long codingTestId, Long studentId);
    List<CodingResult> findByStudentId(Long studentId);
}
