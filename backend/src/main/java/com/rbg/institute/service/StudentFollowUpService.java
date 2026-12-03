package com.rbg.institute.service;

import com.rbg.institute.dto.followup.*;
import com.rbg.institute.enums.FollowUpStatus;
import com.rbg.institute.security.CustomUserDetails;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface StudentFollowUpService {
    StudentNoteDto createNote(Long studentId, StudentNoteCreateRequest request, CustomUserDetails currentUser);
    List<StudentNoteDto> getStudentNotes(Long studentId, CustomUserDetails currentUser);

    StudentFollowUpDto createFollowUp(Long studentId, StudentFollowUpCreateRequest request, CustomUserDetails currentUser);
    List<StudentFollowUpDto> getStudentFollowUps(Long studentId, CustomUserDetails currentUser);
    StudentFollowUpDto updateFollowUpStatus(Long followUpId, StudentFollowUpStatusUpdateRequest request, CustomUserDetails currentUser);

    Page<StudentFollowUpDto> getFollowUps(FollowUpStatus status, Long assignedToId, Long studentId, Pageable pageable);
    FollowUpSummaryDto getFollowUpSummary();
}
