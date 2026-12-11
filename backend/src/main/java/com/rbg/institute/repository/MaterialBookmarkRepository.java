package com.rbg.institute.repository;

import com.rbg.institute.entity.MaterialBookmark;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MaterialBookmarkRepository extends JpaRepository<MaterialBookmark, Long> {
    List<MaterialBookmark> findByStudentIdOrderByCreatedAtDesc(Long studentId);
    Optional<MaterialBookmark> findByMaterialIdAndStudentId(Long materialId, Long studentId);
    boolean existsByMaterialIdAndStudentId(Long materialId, Long studentId);
    void deleteByMaterialIdAndStudentId(Long materialId, Long studentId);
}

