package com.rbg.institute.repository;

import com.rbg.institute.entity.CourseMaterial;
import com.rbg.institute.enums.MaterialType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CourseMaterialRepository extends JpaRepository<CourseMaterial, Long> {

    Optional<CourseMaterial> findByIdAndIsDeletedFalse(Long id);

    @Query(value = "SELECT m FROM CourseMaterial m JOIN FETCH m.course c LEFT JOIN FETCH m.batch b LEFT JOIN FETCH m.category cat " +
            "WHERE m.isDeleted = false " +
            "AND (:courseId IS NULL OR c.id = :courseId) " +
            "AND (:batchId IS NULL OR b.id = :batchId) " +
            "AND (:categoryId IS NULL OR cat.id = :categoryId) " +
            "AND (:materialType IS NULL OR m.materialType = :materialType) " +
            "AND (:published IS NULL OR m.isPublished = :published) " +
            "AND (:subject IS NULL OR :subject = '' OR LOWER(m.subject) LIKE LOWER(CONCAT('%', :subject, '%'))) " +
            "AND (:search IS NULL OR :search = '' OR LOWER(m.title) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(COALESCE(m.description, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(COALESCE(m.subject, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(COALESCE(m.topic, '')) LIKE LOWER(CONCAT('%', :search, '%')))",
           countQuery = "SELECT COUNT(m) FROM CourseMaterial m JOIN m.course c LEFT JOIN m.batch b LEFT JOIN m.category cat " +
            "WHERE m.isDeleted = false " +
            "AND (:courseId IS NULL OR c.id = :courseId) " +
            "AND (:batchId IS NULL OR b.id = :batchId) " +
            "AND (:categoryId IS NULL OR cat.id = :categoryId) " +
            "AND (:materialType IS NULL OR m.materialType = :materialType) " +
            "AND (:published IS NULL OR m.isPublished = :published) " +
            "AND (:subject IS NULL OR :subject = '' OR LOWER(m.subject) LIKE LOWER(CONCAT('%', :subject, '%'))) " +
            "AND (:search IS NULL OR :search = '' OR LOWER(m.title) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(COALESCE(m.description, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(COALESCE(m.subject, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(COALESCE(m.topic, '')) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<CourseMaterial> searchAdminMaterials(
            @Param("search") String search,
            @Param("courseId") Long courseId,
            @Param("batchId") Long batchId,
            @Param("categoryId") Long categoryId,
            @Param("materialType") MaterialType materialType,
            @Param("published") Boolean published,
            @Param("subject") String subject,
            Pageable pageable
    );

    @Query("SELECT DISTINCT m FROM CourseMaterial m " +
            "JOIN FETCH m.course c LEFT JOIN FETCH m.batch b LEFT JOIN FETCH m.category cat " +
            "WHERE m.isDeleted = false AND m.isPublished = true AND m.isEnabled = true " +
            "ORDER BY m.createdAt DESC")
    List<CourseMaterial> findAllPublishedActive();
}

