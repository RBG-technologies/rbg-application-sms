package com.rbg.institute.repository;

import com.rbg.institute.entity.MaterialFileContent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MaterialFileContentRepository extends JpaRepository<MaterialFileContent, Long> {

    Optional<MaterialFileContent> findByMaterialIdAndIsCurrentTrue(Long materialId);

    List<MaterialFileContent> findByMaterialIdOrderByVersionDesc(Long materialId);

    @Modifying
    @Query("UPDATE MaterialFileContent f SET f.isCurrent = false WHERE f.material.id = :materialId AND f.isCurrent = true")
    void markOldVersionsNonCurrent(@Param("materialId") Long materialId);
}

