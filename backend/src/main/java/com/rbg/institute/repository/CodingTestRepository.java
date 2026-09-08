package com.rbg.institute.repository;

import com.rbg.institute.entity.CodingTest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CodingTestRepository extends JpaRepository<CodingTest, Long> {
    List<CodingTest> findByBatchId(Long batchId);
}
