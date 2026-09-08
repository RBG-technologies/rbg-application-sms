package com.rbg.institute.repository;

import com.rbg.institute.entity.Batch;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BatchRepository extends JpaRepository<Batch, Long> {
    Optional<Batch> findByBatchNumber(Integer batchNumber);
    boolean existsByBatchNumber(Integer batchNumber);
    List<Batch> findByCourseId(Long courseId);
}
