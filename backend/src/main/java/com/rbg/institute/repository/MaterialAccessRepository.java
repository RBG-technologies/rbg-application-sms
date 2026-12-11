package com.rbg.institute.repository;

import com.rbg.institute.entity.MaterialAccess;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MaterialAccessRepository extends JpaRepository<MaterialAccess, Long> {

    @Query("SELECT ma FROM MaterialAccess ma LEFT JOIN FETCH ma.batch b LEFT JOIN FETCH ma.student s " +
            "WHERE ma.material.id = :materialId ORDER BY ma.createdAt DESC")
    List<MaterialAccess> findByMaterialIdWithTargets(@Param("materialId") Long materialId);

    List<MaterialAccess> findByMaterialIdAndIsActiveTrue(Long materialId);

    @Query("SELECT ma FROM MaterialAccess ma WHERE ma.isActive = true AND (" +
            "ma.accessScope = 'ALL_COURSE' OR " +
            "(:batchId IS NOT NULL AND ma.batch.id = :batchId) OR " +
            "ma.student.id = :studentId)")
    List<MaterialAccess> findRelevantRulesForStudent(@Param("batchId") Long batchId, @Param("studentId") Long studentId);
}

