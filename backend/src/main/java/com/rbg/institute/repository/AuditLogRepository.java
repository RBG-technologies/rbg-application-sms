package com.rbg.institute.repository;

import com.rbg.institute.entity.AuditLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
    import java.util.List;

    @Repository
    public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {

        Page<AuditLog> findByEntityName(String entityName, Pageable pageable);

        List<AuditLog> findByUserId(Long userId);

        List<AuditLog> findByEntityNameAndEntityIdOrderByCreatedAtDesc(String entityName, String entityId);

        List<AuditLog> findTop20ByOrderByCreatedAtDesc();

        @Query("SELECT a FROM AuditLog a WHERE " +
            "(:userId IS NULL OR a.userId = :userId) AND " +
            "(:action IS NULL OR :action = '' OR LOWER(a.action) = LOWER(:action)) AND " +
            "(:entityName IS NULL OR :entityName = '' OR LOWER(a.entityName) = LOWER(:entityName)) AND " +
            "(:status IS NULL OR :status = '' OR LOWER(a.status) = LOWER(:status)) AND " +
            "(:search IS NULL OR :search = '' OR " +
            " LOWER(a.entityId) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            " LOWER(a.description) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            "LOWER(a.action) LIKE LOWER(CONCAT('%', :search, '%'))) AND " +
            "a.createdAt >= :fromDate AND " +
            "a.createdAt <= :toDate")
        Page<AuditLog> searchAuditLogs(
                @Param("userId") Long userId,
                @Param("action") String action,
                @Param("entityName") String entityName,
                @Param("status") String status,
                @Param("search") String search,
                @Param("fromDate") LocalDateTime fromDate,
                @Param("toDate") LocalDateTime toDate,
                Pageable pageable);

        @Query("SELECT DISTINCT a.action FROM AuditLog a ORDER BY a.action ASC")
        List<String> findDistinctActions();

        @Query("SELECT DISTINCT a.entityName FROM AuditLog a ORDER BY a.entityName ASC")
        List<String> findDistinctEntityNames();
    }
