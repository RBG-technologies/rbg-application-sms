package com.rbg.institute.service;

import com.rbg.institute.dto.studentportal.*;
import com.rbg.institute.enums.SupportTicketStatus;
import com.rbg.institute.security.CustomUserDetails;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface StudentPortalService {

    StudentDashboardOverviewDto getStudentDashboardOverview(CustomUserDetails userDetails);

    // Upcoming Batch Class Sessions
    List<ClassSessionDto> getUpcomingClassesForStudent(CustomUserDetails userDetails);

    List<ClassSessionDto> getClassSessionsForStaff(Long batchId);

    ClassSessionDto createClassSession(CreateClassSessionRequest request, CustomUserDetails userDetails);

    void cancelClassSession(Long sessionId, CustomUserDetails userDetails);

    // Assignments
    List<AssignmentPortalDto> getAssignmentsForStudent(CustomUserDetails userDetails);

    AssignmentPortalDto submitAssignment(Long assignmentId, SubmitAssignmentRequest request, CustomUserDetails userDetails);

    List<AssignmentPortalDto> getAssignmentsForStaff(Long batchId);

    AssignmentPortalDto createAssignment(CreateAssignmentRequest request, CustomUserDetails userDetails);

    List<GradeAssignmentRequest.SubmissionRowDto> getAssignmentSubmissions(Long assignmentId);

    GradeAssignmentRequest.SubmissionRowDto gradeSubmission(Long submissionId, GradeAssignmentRequest request, CustomUserDetails userDetails);

    // Support Tickets
    List<SupportTicketDto> getMySupportTickets(CustomUserDetails userDetails);

    SupportTicketDto createSupportTicket(CreateSupportTicketRequest request, CustomUserDetails userDetails);

    SupportTicketDto replyAsStudent(Long ticketId, ReplySupportTicketRequest request, CustomUserDetails userDetails);

    Page<SupportTicketDto> getAllTicketsForStaff(SupportTicketStatus status, Pageable pageable);

    SupportTicketDto replyAsStaff(Long ticketId, ReplySupportTicketRequest request, CustomUserDetails userDetails);
}

