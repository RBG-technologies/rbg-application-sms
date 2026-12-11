package com.rbg.institute.repository;

import com.rbg.institute.entity.BatchClassSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface BatchClassSessionRepository extends JpaRepository<BatchClassSession, Long> {

    @Query("SELECT s FROM BatchClassSession s JOIN FETCH s.course c JOIN FETCH s.batch b " +
            "WHERE (:batchId IS NULL OR b.id = :batchId) " +
            "ORDER BY s.sessionDate ASC, s.startTime ASC")
    List<BatchClassSession> findByBatchFilter(@Param("batchId") Long batchId);

    @Query("SELECT s FROM BatchClassSession s JOIN FETCH s.course c JOIN FETCH s.batch b " +
            "WHERE b.id = :batchId AND s.sessionDate >= :fromDate AND s.status <> 'CANCELLED' " +
            "ORDER BY s.sessionDate ASC, s.startTime ASC")
    List<BatchClassSession> findUpcomingForBatch(@Param("batchId") Long batchId, @Param("fromDate") LocalDate fromDate);
}

