package com.rbg.institute.repository;

import com.rbg.institute.entity.Announcement;
import com.rbg.institute.enums.AnnouncementStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface AnnouncementRepository extends JpaRepository<Announcement, Long> {

    Page<Announcement> findByStatusOrderByCreatedAtDesc(AnnouncementStatus status, Pageable pageable);

    @Query("SELECT a FROM Announcement a WHERE a.status = 'PUBLISHED' " +
           "AND (a.startDate IS NULL OR a.startDate <= :today) " +
           "AND (a.expiryDate IS NULL OR a.expiryDate >= :today) " +
           "AND (a.targetAudience = 'ALL' " +
           "     OR (:courseId IS NOT NULL AND a.targetCourse.id = :courseId) " +
           "     OR (:batchId IS NOT NULL AND a.targetBatch.id = :batchId) " +
           "     OR (:roleName IS NOT NULL AND a.targetRole = :roleName)) " +
           "ORDER BY a.createdAt DESC")
    List<Announcement> findActiveAnnouncementsForUser(
            @Param("today") LocalDate today,
            @Param("courseId") Long courseId,
            @Param("batchId") Long batchId,
            @Param("roleName") String roleName
    );

    List<Announcement> findTop5ByStatusOrderByCreatedAtDesc(AnnouncementStatus status);
}
