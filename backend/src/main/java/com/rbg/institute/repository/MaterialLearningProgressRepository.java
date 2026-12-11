package com.rbg.institute.repository;

import com.rbg.institute.entity.MaterialLearningProgress;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MaterialLearningProgressRepository extends JpaRepository<MaterialLearningProgress, Long> {
    List<MaterialLearningProgress> findByStudentIdOrderByLastViewedAtDesc(Long studentId);
    Optional<MaterialLearningProgress> findByMaterialIdAndStudentId(Long materialId, Long studentId);
}

