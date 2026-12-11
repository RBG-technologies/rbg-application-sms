package com.rbg.institute.service.impl;

import com.rbg.institute.dto.notification.AnnouncementDto;
import com.rbg.institute.dto.notification.CreateAnnouncementRequest;
import com.rbg.institute.dto.notification.UpdateAnnouncementRequest;
import com.rbg.institute.entity.*;
import com.rbg.institute.enums.AnnouncementStatus;
import com.rbg.institute.enums.AnnouncementTarget;
import com.rbg.institute.enums.NotificationPriority;
import com.rbg.institute.enums.NotificationType;
import com.rbg.institute.exception.ResourceNotFoundException;
import com.rbg.institute.repository.*;
import com.rbg.institute.service.AnnouncementService;
import com.rbg.institute.service.AuditService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AnnouncementServiceImpl implements AnnouncementService {

    private final AnnouncementRepository announcementRepository;
    private final CourseRepository courseRepository;
    private final BatchRepository batchRepository;
    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final NotificationRepository notificationRepository;
    private final AuditService auditService;

    @Override
    @Transactional(readOnly = true)
    public Page<AnnouncementDto> getAnnouncements(Pageable pageable) {
        return announcementRepository.findAll(pageable).map(this::mapToDto);
    }

    @Override
    @Transactional(readOnly = true)
    public List<AnnouncementDto> getActiveAnnouncementsForCurrentUser(Long userId) {
        User user = userRepository.findById(userId).orElse(null);
        if (user == null) return List.of();

        LocalDate today = LocalDate.now();
        Long courseId = null;
        Long batchId = null;
        String roleName = user.getRoles() != null && !user.getRoles().isEmpty()
                ? user.getRoles().iterator().next().getRoleName() : null;

        // Check if user is a student
        Student student = studentRepository.findByUserId(userId).orElse(null);
        if (student != null && student.getBatch() != null) {
            batchId = student.getBatch().getId();
            if (student.getBatch().getCourse() != null) {
                courseId = student.getBatch().getCourse().getId();
            }
        }

        return announcementRepository.findActiveAnnouncementsForUser(today, courseId, batchId, roleName)
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public AnnouncementDto getAnnouncementById(Long id) {
        Announcement announcement = announcementRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Announcement not found with id: " + id));
        return mapToDto(announcement);
    }

    @Override
    @Transactional
    public AnnouncementDto createAnnouncement(CreateAnnouncementRequest request, Long userId) {
        Announcement announcement = new Announcement();
        announcement.setTitle(request.getTitle());
        announcement.setMessage(request.getMessage());
        announcement.setPriority(request.getPriority() != null ? request.getPriority() : NotificationPriority.NORMAL);
        announcement.setTargetAudience(request.getTargetAudience());

        if (request.getTargetCourseId() != null) {
            Course course = courseRepository.findById(request.getTargetCourseId())
                    .orElseThrow(() -> new ResourceNotFoundException("Target course not found: " + request.getTargetCourseId()));
            announcement.setTargetCourse(course);
        }

        if (request.getTargetBatchId() != null) {
            Batch batch = batchRepository.findById(request.getTargetBatchId())
                    .orElseThrow(() -> new ResourceNotFoundException("Target batch not found: " + request.getTargetBatchId()));
            announcement.setTargetBatch(batch);
        }

        boolean publishNow = Boolean.TRUE.equals(request.getPublishImmediately());
        announcement.setStatus(publishNow ? AnnouncementStatus.PUBLISHED : AnnouncementStatus.DRAFT);
        announcement.setStartDate(request.getStartDate() != null ? request.getStartDate() : LocalDate.now());
        announcement.setExpiryDate(request.getExpiryDate());
        announcement.setCreatedBy(userId);

        Announcement saved = announcementRepository.save(announcement);

        auditService.logEvent(userId, "ANNOUNCEMENT_CREATED", "Announcement",
                saved.getId().toString(), null, "Created announcement: " + saved.getTitle(), null);

        // Fan-out notifications to target audience safely if published immediately
        if (publishNow) {
            fanOutAnnouncementNotifications(saved);
        }

        return mapToDto(saved);
    }

    @Override
    @Transactional
    public AnnouncementDto updateAnnouncement(Long id, UpdateAnnouncementRequest request, Long userId) {
        Announcement announcement = announcementRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Announcement not found with id: " + id));

        if (request.getTitle() != null && !request.getTitle().isBlank()) {
            announcement.setTitle(request.getTitle());
        }
        if (request.getMessage() != null && !request.getMessage().isBlank()) {
            announcement.setMessage(request.getMessage());
        }
        if (request.getPriority() != null) {
            announcement.setPriority(request.getPriority());
        }
        if (request.getTargetAudience() != null) {
            announcement.setTargetAudience(request.getTargetAudience());
        }
        if (request.getTargetCourseId() != null) {
            Course course = courseRepository.findById(request.getTargetCourseId()).orElse(null);
            announcement.setTargetCourse(course);
        }
        if (request.getTargetBatchId() != null) {
            Batch batch = batchRepository.findById(request.getTargetBatchId()).orElse(null);
            announcement.setTargetBatch(batch);
        }
        if (request.getTargetRole() != null) {
            announcement.setTargetRole(request.getTargetRole());
        }
        if (request.getStatus() != null) {
            announcement.setStatus(request.getStatus());
        }
        if (request.getStartDate() != null) {
            announcement.setStartDate(request.getStartDate());
        }
        if (request.getExpiryDate() != null) {
            announcement.setExpiryDate(request.getExpiryDate());
        }

        Announcement saved = announcementRepository.save(announcement);

        auditService.logEvent(userId, "ANNOUNCEMENT_UPDATED", "Announcement",
                saved.getId().toString(), null, "Updated announcement: " + saved.getTitle(), null);

        return mapToDto(saved);
    }

    @Override
    @Transactional
    public AnnouncementDto publishAnnouncement(Long id, Long userId) {
        Announcement announcement = announcementRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Announcement not found with id: " + id));

        announcement.setStatus(AnnouncementStatus.PUBLISHED);
        Announcement saved = announcementRepository.save(announcement);

        auditService.logEvent(userId, "ANNOUNCEMENT_PUBLISHED", "Announcement",
                saved.getId().toString(), null, "Published announcement: " + saved.getTitle(), null);

        fanOutAnnouncementNotifications(saved);

        return mapToDto(saved);
    }

    @Override
    @Transactional
    public AnnouncementDto deactivateAnnouncement(Long id, Long userId) {
        Announcement announcement = announcementRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Announcement not found with id: " + id));

        announcement.setStatus(AnnouncementStatus.CANCELLED);
        Announcement saved = announcementRepository.save(announcement);

        auditService.logEvent(userId, "ANNOUNCEMENT_CANCELLED", "Announcement",
                saved.getId().toString(), null, "Deactivated announcement: " + saved.getTitle(), null);

        return mapToDto(saved);
    }

    @Override
    @Transactional
    public void deleteAnnouncement(Long id, Long userId) {
        Announcement announcement = announcementRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Announcement not found with id: " + id));
        String title = announcement.getTitle();
        announcementRepository.delete(announcement);

        auditService.logEvent(userId, "ANNOUNCEMENT_DELETED", "Announcement",
                id.toString(), title, "Deleted announcement: " + title, null);
    }

    private void fanOutAnnouncementNotifications(Announcement announcement) {
        try {
            Set<User> recipients = new HashSet<>();

            if (announcement.getTargetAudience() == AnnouncementTarget.ALL) {
                recipients.addAll(userRepository.findAll());
            } else if (announcement.getTargetAudience() == AnnouncementTarget.BATCH && announcement.getTargetBatch() != null) {
                List<Student> students = studentRepository.findByBatchId(announcement.getTargetBatch().getId());
                for (Student s : students) {
                    if (s.getUser() != null) recipients.add(s.getUser());
                }
            } else if (announcement.getTargetAudience() == AnnouncementTarget.ROLE && announcement.getTargetRole() != null) {
                for (User u : userRepository.findAll()) {
                    if (u.getRoles() != null && u.getRoles().stream().anyMatch(r -> r.getRoleName().equalsIgnoreCase(announcement.getTargetRole()))) {
                        recipients.add(u);
                    }
                }
            } else {
                recipients.addAll(userRepository.findAll());
            }

            for (User recipient : recipients) {
                String idempotencyKey = "ANNOUNCEMENT_" + announcement.getId() + "_USER_" + recipient.getId();
                if (!notificationRepository.existsByIdempotencyKey(idempotencyKey)) {
                    Notification n = new Notification();
                    n.setRecipient(recipient);
                    n.setType(NotificationType.GENERAL_ANNOUNCEMENT);
                    n.setTitle(announcement.getTitle());
                    n.setMessage(announcement.getMessage());
                    n.setPriority(announcement.getPriority());
                    n.setActionUrl("/announcements");
                    n.setReferenceType("ANNOUNCEMENT");
                    n.setReferenceId(announcement.getId());
                    n.setIdempotencyKey(idempotencyKey);
                    n.setCreatedAt(LocalDateTime.now());
                    notificationRepository.save(n);
                }
            }
        } catch (Exception e) {
            log.warn("Fail-safe: Could not fan-out announcement notifications: {}", e.getMessage());
        }
    }

    private AnnouncementDto mapToDto(Announcement a) {
        String creatorUsername = "System";
        if (a.getCreatedBy() != null) {
            creatorUsername = userRepository.findById(a.getCreatedBy())
                    .map(User::getUsername)
                    .orElse("User #" + a.getCreatedBy());
        }

        return AnnouncementDto.builder()
                .id(a.getId())
                .title(a.getTitle())
                .message(a.getMessage())
                .priority(a.getPriority())
                .targetAudience(a.getTargetAudience())
                .targetCourseId(a.getTargetCourse() != null ? a.getTargetCourse().getId() : null)
                .targetCourseName(a.getTargetCourse() != null ? a.getTargetCourse().getCourseName() : null)
                .targetBatchId(a.getTargetBatch() != null ? a.getTargetBatch().getId() : null)
                .targetBatchName(a.getTargetBatch() != null ? a.getTargetBatch().getBatchName() : null)
                .targetRole(a.getTargetRole())
                .status(a.getStatus())
                .startDate(a.getStartDate())
                .expiryDate(a.getExpiryDate())
                .createdByUsername(creatorUsername)
                .createdAt(a.getCreatedAt())
                .updatedAt(a.getUpdatedAt())
                .build();
    }
}
