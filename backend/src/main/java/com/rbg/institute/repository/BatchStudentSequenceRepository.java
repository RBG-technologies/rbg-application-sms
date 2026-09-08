package com.rbg.institute.repository;

import com.rbg.institute.entity.BatchStudentSequence;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface BatchStudentSequenceRepository extends JpaRepository<BatchStudentSequence, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM BatchStudentSequence s WHERE s.batch.id = :batchId")
    Optional<BatchStudentSequence> findByBatchIdForUpdate(@Param("batchId") Long batchId);

    Optional<BatchStudentSequence> findByBatchId(Long batchId);
}
