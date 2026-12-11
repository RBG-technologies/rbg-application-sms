package com.rbg.institute.repository;

import com.rbg.institute.entity.MaterialViewLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MaterialViewLogRepository extends JpaRepository<MaterialViewLog, Long> {

    @Query("SELECT l FROM MaterialViewLog l JOIN FETCH l.material m JOIN FETCH l.user u LEFT JOIN FETCH l.student s " +
            "WHERE (:materialId IS NULL OR m.id = :materialId) ORDER BY l.viewedAt DESC")
    Page<MaterialViewLog> findAccessLogs(@Param("materialId") Long materialId, Pageable pageable);

    @Query("SELECT l FROM MaterialViewLog l JOIN FETCH l.material m WHERE l.student.id = :studentId ORDER BY l.viewedAt DESC")
    List<MaterialViewLog> findRecentByStudentId(@Param("studentId") Long studentId, Pageable pageable);

    long countByMaterialId(Long materialId);

    @Query("SELECT COUNT(DISTINCT l.student.id) FROM MaterialViewLog l WHERE l.material.id = :materialId AND l.student IS NOT NULL")
    long countDistinctStudentsByMaterialId(@Param("materialId") Long materialId);
}

