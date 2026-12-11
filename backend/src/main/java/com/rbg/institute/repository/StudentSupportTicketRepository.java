package com.rbg.institute.repository;

import com.rbg.institute.entity.StudentSupportTicket;
import com.rbg.institute.enums.SupportTicketStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface StudentSupportTicketRepository extends JpaRepository<StudentSupportTicket, Long> {

    List<StudentSupportTicket> findByStudentIdOrderByCreatedAtDesc(Long studentId);

    Optional<StudentSupportTicket> findByIdAndStudentId(Long id, Long studentId);

    @Query(value = "SELECT t FROM StudentSupportTicket t JOIN FETCH t.student s LEFT JOIN FETCH t.relatedMaterial m " +
            "WHERE (:status IS NULL OR t.status = :status) ORDER BY t.createdAt DESC",
           countQuery = "SELECT COUNT(t) FROM StudentSupportTicket t WHERE (:status IS NULL OR t.status = :status)")
    Page<StudentSupportTicket> findAllForStaff(@Param("status") SupportTicketStatus status, Pageable pageable);
}

