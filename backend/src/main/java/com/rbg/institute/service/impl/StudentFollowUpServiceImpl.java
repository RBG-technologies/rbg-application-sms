package com.rbg.institute.service.impl;

import com.rbg.institute.dto.followup.*;
import com.rbg.institute.entity.Notification;
import com.rbg.institute.entity.Student;
import com.rbg.institute.entity.StudentFollowUp;
import com.rbg.institute.entity.StudentNote;
import com.rbg.institute.entity.User;
import com.rbg.institute.enums.FollowUpStatus;
import com.rbg.institute.enums.NotificationPriority;
import com.rbg.institute.enums.NotificationType;
import com.rbg.institute.exception.BadRequestException;
import com.rbg.institute.exception.ResourceNotFoundException;
import com.rbg.institute.repository.NotificationRepository;
import com.rbg.institute.repository.StudentFollowUpRepository;
import com.rbg.institute.repository.StudentNoteRepository;
import com.rbg.institute.repository.StudentRepository;
import com.rbg.institute.repository.UserRepository;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.AuditService;
import com.rbg.institute.service.StudentFollowUpService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class StudentFollowUpServiceImpl implements StudentFollowUpService {

    private final StudentFollowUpRepository followUpRepository;
    private final StudentNoteRepository noteRepository;
    private final StudentRepository studentRepository;
    private final UserRepository userRepository;
    private final NotificationRepository notificationRepository;
    private final AuditService auditService;

    @Override
    @Transactional
    public StudentNoteDto createNote(Long studentId, StudentNoteCreateRequest request, CustomUserDetails currentUser) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with ID: " + studentId));

        User author = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + currentUser.getId()));

        StudentNote note = new StudentNote();
        note.setStudent(student);
        note.setNote(request.getNote());
        note.setNoteType(request.getNoteType() != null ? request.getNoteType() : com.rbg.institute.enums.NoteType.GENERAL);
        note.setCreatedBy(author);

        StudentNote saved = noteRepository.save(note);

        auditService.logEvent(
                currentUser.getId(),
                "NOTE_CREATE",
                "StudentNote",
                String.valueOf(saved.getId()),
                String.format("Added %s note for student %s (%s)", saved.getNoteType(), student.getFullName(), student.getStudentCode()),
                null,
                null,
                null,
                null,
                "SUCCESS"
        );

        return mapToNoteDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<StudentNoteDto> getStudentNotes(Long studentId, CustomUserDetails currentUser) {
        if (!studentRepository.existsById(studentId)) {
            throw new ResourceNotFoundException("Student not found with ID: " + studentId);
        }
        return noteRepository.findByStudentIdOrderByCreatedAtDesc(studentId).stream()
                .map(this::mapToNoteDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public StudentFollowUpDto createFollowUp(Long studentId, StudentFollowUpCreateRequest request, CustomUserDetails currentUser) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with ID: " + studentId));

        User creator = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + currentUser.getId()));

        User assignedTo = null;
        if (request.getAssignedToId() != null) {
            assignedTo = userRepository.findById(request.getAssignedToId())
                    .orElseThrow(() -> new ResourceNotFoundException("Assigned user not found with ID: " + request.getAssignedToId()));
        }

        StudentFollowUp followUp = new StudentFollowUp();
        followUp.setStudent(student);
        followUp.setDueDate(request.getDueDate());
        followUp.setPurpose(request.getPurpose());
        followUp.setStatus(FollowUpStatus.PENDING);
        followUp.setNotes(request.getNotes());
        followUp.setCreatedBy(creator);
        followUp.setAssignedTo(assignedTo);

        StudentFollowUp saved = followUpRepository.save(followUp);

        // Notify assigned staff if present
        if (assignedTo != null && !assignedTo.getId().equals(currentUser.getId())) {
            Notification notification = Notification.builder()
                    .recipient(assignedTo)
                    .student(student)
                    .type(NotificationType.FOLLOW_UP_DUE)
                    .title("New Follow-up Assigned")
                    .message(String.format("You have been assigned a follow-up for student %s (%s) due on %s. Purpose: %s",
                            student.getFullName(), student.getStudentCode(), request.getDueDate(), request.getPurpose()))
                    .priority(NotificationPriority.HIGH)
                    .actionUrl("/students/" + student.getId())
                    .referenceType("FOLLOW_UP")
                    .referenceId(saved.getId())
                    .build();
            notificationRepository.save(notification);
        }

        auditService.logEvent(
                currentUser.getId(),
                "FOLLOW_UP_CREATE",
                "StudentFollowUp",
                String.valueOf(saved.getId()),
                String.format("Scheduled %s follow-up for student %s (%s) due on %s",
                        saved.getPurpose(), student.getFullName(), student.getStudentCode(), saved.getDueDate()),
                null,
                null,
                null,
                null,
                "SUCCESS"
        );

        return mapToFollowUpDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<StudentFollowUpDto> getStudentFollowUps(Long studentId, CustomUserDetails currentUser) {
        if (!studentRepository.existsById(studentId)) {
            throw new ResourceNotFoundException("Student not found with ID: " + studentId);
        }
        return followUpRepository.findByStudentIdOrderByDueDateDescCreatedAtDesc(studentId).stream()
                .map(this::mapToFollowUpDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public StudentFollowUpDto updateFollowUpStatus(Long followUpId, StudentFollowUpStatusUpdateRequest request, CustomUserDetails currentUser) {
        StudentFollowUp followUp = followUpRepository.findById(followUpId)
                .orElseThrow(() -> new ResourceNotFoundException("Follow-up not found with ID: " + followUpId));

        FollowUpStatus oldStatus = followUp.getStatus();
        followUp.setStatus(request.getStatus());

        if (request.getStatus() == FollowUpStatus.COMPLETED) {
            followUp.setCompletedAt(LocalDateTime.now());
        }

        if (request.getResolutionNotes() != null && !request.getResolutionNotes().isBlank()) {
            String updatedNotes = (followUp.getNotes() != null ? followUp.getNotes() + "\n" : "") +
                    "[Resolution Note by " + currentUser.getUsername() + "]: " + request.getResolutionNotes();
            followUp.setNotes(updatedNotes);
        }

        StudentFollowUp saved = followUpRepository.save(followUp);

        auditService.logEvent(
                currentUser.getId(),
                "FOLLOW_UP_STATUS_UPDATE",
                "StudentFollowUp",
                String.valueOf(saved.getId()),
                String.format("Updated follow-up ID: %d status from %s to %s", saved.getId(), oldStatus, saved.getStatus()),
                oldStatus.name(),
                saved.getStatus().name(),
                null,
                null,
                "SUCCESS"
        );

        return mapToFollowUpDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<StudentFollowUpDto> getFollowUps(FollowUpStatus status, Long assignedToId, Long studentId, Pageable pageable) {
        return followUpRepository.findFollowUps(status, assignedToId, studentId, pageable)
                .map(this::mapToFollowUpDto);
    }

    @Override
    @Transactional(readOnly = true)
    public FollowUpSummaryDto getFollowUpSummary() {
        LocalDate today = LocalDate.now();
        long total = followUpRepository.count();
        long pending = followUpRepository.countByStatus(FollowUpStatus.PENDING);
        long todayCount = followUpRepository.countToday(today);
        long overdue = followUpRepository.countOverdue(today);
        long completed = followUpRepository.countByStatus(FollowUpStatus.COMPLETED);

        return FollowUpSummaryDto.builder()
                .total(total)
                .pending(pending)
                .today(todayCount)
                .overdue(overdue)
                .completed(completed)
                .build();
    }

    private StudentNoteDto mapToNoteDto(StudentNote note) {
        return StudentNoteDto.builder()
                .id(note.getId())
                .studentId(note.getStudent().getId())
                .note(note.getNote())
                .noteType(note.getNoteType())
                .createdById(note.getCreatedBy().getId())
                .createdByName(note.getCreatedBy().getFullName())
                .createdAt(note.getCreatedAt())
                .build();
    }

    private StudentFollowUpDto mapToFollowUpDto(StudentFollowUp f) {
        LocalDate today = LocalDate.now();
        boolean isOverdue = f.getStatus() == FollowUpStatus.PENDING && f.getDueDate().isBefore(today);

        return StudentFollowUpDto.builder()
                .id(f.getId())
                .studentId(f.getStudent().getId())
                .studentName(f.getStudent().getFullName())
                .studentCode(f.getStudent().getStudentCode())
                .studentPhone(f.getStudent().getPhone())
                .assignedToId(f.getAssignedTo() != null ? f.getAssignedTo().getId() : null)
                .assignedToName(f.getAssignedTo() != null ? f.getAssignedTo().getFullName() : "Unassigned")
                .dueDate(f.getDueDate())
                .purpose(f.getPurpose())
                .status(f.getStatus())
                .notes(f.getNotes())
                .createdById(f.getCreatedBy().getId())
                .createdByName(f.getCreatedBy().getFullName())
                .createdAt(f.getCreatedAt())
                .completedAt(f.getCompletedAt())
                .isOverdue(isOverdue)
                .build();
    }
}
