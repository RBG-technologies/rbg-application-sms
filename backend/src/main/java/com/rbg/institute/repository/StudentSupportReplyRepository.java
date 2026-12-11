package com.rbg.institute.repository;

import com.rbg.institute.entity.StudentSupportReply;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StudentSupportReplyRepository extends JpaRepository<StudentSupportReply, Long> {

    @Query("SELECT r FROM StudentSupportReply r JOIN FETCH r.responder u WHERE r.ticket.id = :ticketId ORDER BY r.createdAt ASC")
    List<StudentSupportReply> findByTicketIdWithResponder(@Param("ticketId") Long ticketId);
}

