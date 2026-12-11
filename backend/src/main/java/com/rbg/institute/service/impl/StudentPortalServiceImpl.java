package com.rbg.institute.service.impl;

import com.rbg.institute.dto.material.CourseMaterialDto;
import com.rbg.institute.dto.notification.AnnouncementDto;
import com.rbg.institute.dto.onlineexam.StudentAvailableExamDto;
import com.rbg.institute.dto.studentportal.*;
import com.rbg.institute.entity.*;
import com.rbg.institute.enums.*;
import com.rbg.institute.exception.BadRequestException;
import com.rbg.institute.exception.ResourceNotFoundException;
import com.rbg.institute.repository.*;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.security.StudentIdentityResolver;
import com.rbg.institute.service.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class StudentPortalServiceImpl implements StudentPortalService {

    private final StudentIdentityResolver studentResolver;
    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final BatchRepository batchRepository;
    private final UserRepository userRepository;
    private final AttendanceRepository attendanceRepository;
    private final ExamAttemptService examAttemptService;
    private final ExamAttemptRepository examAttemptRepository;
    private final AnnouncementService announcementService;
    private final CourseMaterialService materialService;
    private final CourseMaterialRepository materialRepository;
    private final BatchClassSessionRepository classSessionRepository;
    private final AssignmentRepository assignmentRepository;
    private final AssignmentSubmissionRepository assignmentSubmissionRepository;
    private final StudentSupportTicketRepository ticketRepository;
    private final StudentSupportReplyRepository replyRepository;
    private final NotificationRepository notificationRepository;
    private final AuditService auditService;

    @Override
    @Transactional(readOnly = true)
    public StudentDashboardOverviewDto getStudentDashboardOverview(CustomUserDetails userDetails) {
        return getStudentDashboardOverview(userDetails, null);
    }

    @Override
    @Transactional(readOnly = true)
    public StudentDashboardOverviewDto getStudentDashboardOverview(CustomUserDetails userDetails, Long previewStudentId) {
        Optional<Student> studentOpt = studentResolver.resolveStudentOrPreview(userDetails, previewStudentId);
        boolean isSuperAdminPreview = studentResolver.isSuperAdmin(userDetails) && studentResolver.findStudent(userDetails).isEmpty();

        List<StudentDashboardOverviewDto.PreviewStudentOption> previewOptions = isSuperAdminPreview
                ? studentRepository.findAll(PageRequest.of(0, 100, Sort.by(Sort.Direction.DESC, "id"))).getContent()
                        .stream()
                        .map(s -> StudentDashboardOverviewDto.PreviewStudentOption.builder()
                                .studentId(s.getId())
                                .studentCode(s.getStudentCode())
                                .fullName(s.getFullName())
                                .courseName(s.getBatch() != null && s.getBatch().getCourse() != null ? s.getBatch().getCourse().getCourseName() : null)
                                .batchNumber(s.getBatch() != null ? s.getBatch().getBatchNumber() : null)
                                .batchName(s.getBatch() != null ? s.getBatch().getBatchName() : null)
                                .build())
                        .toList()
                : List.of();

        if (studentOpt.isEmpty()) {
            if (!studentResolver.isSuperAdmin(userDetails)) {
                studentResolver.requireStudent(userDetails);
            }
            List<AnnouncementDto> announcements = announcementService.getActiveAnnouncementsForCurrentUser(userDetails.getId())
                    .stream().limit(5).toList();
            return StudentDashboardOverviewDto.builder()
                    .studentCode("PREVIEW")
                    .studentName("Student Portal Preview")
                    .courseName("No Students Enrolled Yet")
                    .attendancePercentage(100.0)
                    .presentDays(0L)
                    .totalAttendanceDays(0L)
                    .courseProgressPercentage(0.0)
                    .completedTopicsCount(0)
                    .pendingTopicsCount(0)
                    .totalAssignedMaterials(0)
                    .upcomingExamsCount(0)
                    .pendingAssignmentsCount(0)
                    .overallExamAveragePercent(0.0)
                    .completedTopics(List.of())
                    .pendingTopics(List.of())
                    .recentMaterials(List.of())
                    .recentlyViewedMaterials(List.of())
                    .upcomingClasses(List.of())
                    .upcomingExams(List.of())
                    .recentAnnouncements(announcements)
                    .examPerformanceTrends(List.of())
                    .previewMode(true)
                    .previewStudents(previewOptions)
                    .build();
        }

        Student student = studentOpt.get();
        Batch batch = student.getBatch();
        Course course = batch != null ? batch.getCourse() : null;

        // 1. Attendance Overview
        List<Attendance> attendanceList = attendanceRepository.findByStudentId(student.getId());
        long totalDays = attendanceList.size();
        long presentDays = attendanceList.stream()
                .filter(a -> a.getStatus() == AttendanceStatus.PRESENT)
                .count();
        double attendancePct = totalDays > 0 ? Math.round((presentDays * 1000.0) / totalDays) / 10.0 : 100.0;

        // 2. Materials & Learning Progress
        List<CourseMaterialDto> allAssigned = materialService
                .getStudentMaterials(userDetails, null, null, null, null, false, PageRequest.of(0, 200), student.getId())
                .getContent();
        List<CourseMaterialDto> recentMaterials = allAssigned.stream().limit(5).toList();
        List<CourseMaterialDto> recentlyViewed = materialService.getRecentlyViewedMaterials(userDetails, 5, student.getId());

        List<String> completedTopics = new ArrayList<>();
        List<String> pendingTopics = new ArrayList<>();
        for (CourseMaterialDto m : allAssigned) {
            String label = StringUtils.hasText(m.getTopic()) ? m.getTopic() : m.getTitle();
            if (Boolean.TRUE.equals(m.getCompleted())) {
                if (!completedTopics.contains(label)) completedTopics.add(label);
            } else {
                if (!pendingTopics.contains(label)) pendingTopics.add(label);
            }
        }
        int totalMats = allAssigned.size();
        long completedMatsCount = allAssigned.stream().filter(m -> Boolean.TRUE.equals(m.getCompleted())).count();
        double courseProgressPct = totalMats > 0
                ? Math.round((completedMatsCount * 1000.0) / totalMats) / 10.0
                : 0.0;

        // 3. Exams & Performance Trends
        List<StudentAvailableExamDto> availableExams = examAttemptService.getAvailableExamsForStudent(student.getId());
        List<StudentDashboardOverviewDto.UpcomingExamSummary> upcomingExams = availableExams.stream()
                .filter(e -> e.getAttemptStatus() == null || e.getAttemptStatus() == AttemptStatus.IN_PROGRESS)
                .limit(5)
                .map(e -> StudentDashboardOverviewDto.UpcomingExamSummary.builder()
                        .examId(e.getExamId())
                        .examName(e.getExamName())
                        .examType(e.getExamType() != null ? e.getExamType().name() : null)
                        .durationMinutes(e.getDurationMinutes())
                        .startTime(e.getExamDate() != null ? e.getExamDate().atStartOfDay() : null)
                        .attemptStatus(e.getAttemptStatus() != null ? e.getAttemptStatus().name() : "NOT_STARTED")
                        .build())
                .toList();

        List<ExamAttempt> publishedAttempts = examAttemptRepository.findPublishedResultsByStudentId(student.getId());
        List<StudentDashboardOverviewDto.ExamPerformancePoint> performancePoints = publishedAttempts.stream()
                .limit(8)
                .map(a -> StudentDashboardOverviewDto.ExamPerformancePoint.builder()
                        .attemptId(a.getId())
                        .examId(a.getOnlineExam().getId())
                        .examName(a.getOnlineExam().getExamName())
                        .examType(a.getOnlineExam().getExamType() != null ? a.getOnlineExam().getExamType().name() : null)
                        .marksObtained(a.getScore() != null ? a.getScore().doubleValue() : 0.0)
                        .totalMarks(a.getOnlineExam().getMaxMarks() != null ? a.getOnlineExam().getMaxMarks().doubleValue() : 100.0)
                        .percentage(a.getPercentage() != null ? a.getPercentage().doubleValue() : 0.0)
                        .result(a.getResult() != null ? a.getResult().name() : "PENDING")
                        .submittedAt(a.getSubmittedAt())
                        .build())
                .toList();

        double examAvg = performancePoints.isEmpty() ? 0.0 : Math.round(
                performancePoints.stream().mapToDouble(StudentDashboardOverviewDto.ExamPerformancePoint::getPercentage).average().orElse(0.0) * 10.0
        ) / 10.0;

        // 4. Assignments pending count
        int pendingAssignments = 0;
        if (batch != null) {
            List<Assignment> batchAssignments = assignmentRepository.findPublishedByBatchId(batch.getId());
            Set<Long> submittedIds = assignmentSubmissionRepository.findByStudentId(student.getId()).stream()
                    .filter(s -> s.getStatus() != AssignmentStatus.PENDING)
                    .map(s -> s.getAssignment().getId())
                    .collect(Collectors.toSet());
            pendingAssignments = (int) batchAssignments.stream().filter(a -> !submittedIds.contains(a.getId())).count();
        }

        // 5. Upcoming Classes
        List<ClassSessionDto> upcomingClasses = getUpcomingClassesForStudent(userDetails, student.getId());

        // 6. Recent Announcements
        List<AnnouncementDto> announcements = announcementService.getActiveAnnouncementsForCurrentUser(userDetails.getId())
                .stream().limit(5).toList();

        return StudentDashboardOverviewDto.builder()
                .studentId(student.getId())
                .studentCode(student.getStudentCode())
                .studentName(student.getFullName())
                .email(student.getEmail())
                .courseId(course != null ? course.getId() : null)
                .courseName(course != null ? course.getCourseName() : null)
                .batchId(batch != null ? batch.getId() : null)
                .batchNumber(batch != null ? batch.getBatchNumber() : null)
                .batchName(batch != null ? batch.getBatchName() : null)
                .batchTiming(batch != null ? batch.getTiming() : null)
                .trainerName(batch != null ? batch.getTrainerName() : null)
                .previewMode(isSuperAdminPreview)
                .previewStudents(previewOptions)
                .attendancePercentage(attendancePct)
                .presentDays(presentDays)
                .totalAttendanceDays(totalDays)
                .courseProgressPercentage(courseProgressPct)
                .completedTopicsCount(completedTopics.size())
                .pendingTopicsCount(pendingTopics.size())
                .totalAssignedMaterials(totalMats)
                .upcomingExamsCount(upcomingExams.size())
                .pendingAssignmentsCount(pendingAssignments)
                .overallExamAveragePercent(examAvg)
                .completedTopics(completedTopics)
                .pendingTopics(pendingTopics)
                .recentMaterials(recentMaterials)
                .recentlyViewedMaterials(recentlyViewed)
                .upcomingClasses(upcomingClasses)
                .upcomingExams(upcomingExams)
                .recentAnnouncements(announcements)
                .examPerformanceTrends(performancePoints)
                .build();
    }

    // ==================== UPCOMING CLASS SESSIONS ====================

    @Override
    @Transactional(readOnly = true)
    public List<ClassSessionDto> getUpcomingClassesForStudent(CustomUserDetails userDetails) {
        return getUpcomingClassesForStudent(userDetails, null);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ClassSessionDto> getUpcomingClassesForStudent(CustomUserDetails userDetails, Long previewStudentId) {
        Optional<Student> studentOpt = studentResolver.resolveStudentOrPreview(userDetails, previewStudentId);
        if (studentOpt.isEmpty()) {
            if (studentResolver.isSuperAdmin(userDetails)) return List.of();
            studentResolver.requireStudent(userDetails);
        }
        Student student = studentOpt.get();
        if (student.getBatch() == null) {
            return List.of();
        }
        return classSessionRepository.findUpcomingForBatch(student.getBatch().getId(), LocalDate.now()).stream()
                .limit(6)
                .map(this::mapClassSession)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ClassSessionDto> getClassSessionsForStaff(Long batchId) {
        return classSessionRepository.findByBatchFilter(batchId).stream()
                .map(this::mapClassSession)
                .toList();
    }

    @Override
    @Transactional
    public ClassSessionDto createClassSession(CreateClassSessionRequest request, CustomUserDetails userDetails) {
        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + request.getCourseId()));
        Batch batch = batchRepository.findById(request.getBatchId())
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + request.getBatchId()));

        BatchClassSession session = new BatchClassSession();
        session.setCourse(course);
        session.setBatch(batch);
        session.setTopic(request.getTopic().trim());
        session.setDescription(request.getDescription());
        session.setSessionDate(request.getSessionDate());
        session.setStartTime(request.getStartTime().trim());
        session.setEndTime(request.getEndTime().trim());
        session.setTrainerName(StringUtils.hasText(request.getTrainerName()) ? request.getTrainerName().trim() : batch.getTrainerName());
        session.setMeetingUrl(StringUtils.hasText(request.getMeetingUrl()) ? request.getMeetingUrl().trim() : null);
        session.setStatus("SCHEDULED");
        session.setCreatedBy(userDetails.getId());
        BatchClassSession saved = classSessionRepository.save(session);

        // Notify batch students
        for (Student s : studentRepository.findByBatchId(batch.getId())) {
            notifyStudentUser(s, NotificationType.CLASS_SESSION_SCHEDULED,
                    "Live Class Scheduled: " + saved.getTopic(),
                    "Class scheduled on " + saved.getSessionDate() + " (" + saved.getStartTime() + " - " + saved.getEndTime() + ").",
                    "/student-dashboard", "CLASS_" + saved.getId() + "_" + s.getId());
        }

        auditService.logEvent(userDetails.getId(), "CLASS_SESSION_CREATE", "BatchClassSession",
                String.valueOf(saved.getId()), "Scheduled class '" + saved.getTopic() + "'", null, null, null, null, "SUCCESS");

        return mapClassSession(saved);
    }

    @Override
    @Transactional
    public void cancelClassSession(Long sessionId, CustomUserDetails userDetails) {
        BatchClassSession session = classSessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Class session not found with id: " + sessionId));
        session.setStatus("CANCELLED");
        session.setUpdatedBy(userDetails.getId());
        classSessionRepository.save(session);
    }

    // ==================== ASSIGNMENTS ====================

    @Override
    @Transactional(readOnly = true)
    public List<AssignmentPortalDto> getAssignmentsForStudent(CustomUserDetails userDetails) {
        return getAssignmentsForStudent(userDetails, null);
    }

    @Override
    @Transactional(readOnly = true)
    public List<AssignmentPortalDto> getAssignmentsForStudent(CustomUserDetails userDetails, Long previewStudentId) {
        Optional<Student> studentOpt = studentResolver.resolveStudentOrPreview(userDetails, previewStudentId);
        if (studentOpt.isEmpty()) {
            if (studentResolver.isSuperAdmin(userDetails)) return List.of();
            studentResolver.requireStudent(userDetails);
        }
        Student student = studentOpt.get();
        if (student.getBatch() == null) return List.of();

        List<Assignment> assignments = assignmentRepository.findPublishedByBatchId(student.getBatch().getId());
        Map<Long, AssignmentSubmission> subMap = assignmentSubmissionRepository.findByStudentId(student.getId()).stream()
                .collect(Collectors.toMap(s -> s.getAssignment().getId(), s -> s, (a, b) -> a));

        return assignments.stream().map(a -> {
            AssignmentSubmission sub = subMap.get(a.getId());
            return AssignmentPortalDto.builder()
                    .id(a.getId())
                    .assignmentName(a.getAssignmentName())
                    .description(a.getDescription())
                    .courseId(a.getCourse().getId())
                    .courseName(a.getCourse().getCourseName())
                    .batchId(a.getBatch().getId())
                    .batchNumber(a.getBatch().getBatchNumber())
                    .batchName(a.getBatch().getBatchName())
                    .assignedDate(a.getAssignedDate())
                    .dueDate(a.getDueDate())
                    .maxMarks(a.getMaxMarks())
                    .allowSubmission(a.getAllowSubmission())
                    .isPublished(a.getIsPublished())
                    .submissionId(sub != null ? sub.getId() : null)
                    .submissionStatus(sub != null ? sub.getStatus().name() : "PENDING")
                    .submissionDate(sub != null ? sub.getSubmissionDate() : null)
                    .submissionText(sub != null ? sub.getSubmissionText() : null)
                    .submissionUrl(sub != null ? sub.getSubmissionUrl() : null)
                    .marks(sub != null ? sub.getMarks() : null)
                    .feedback(sub != null ? (sub.getFeedback() != null ? sub.getFeedback() : sub.getRemarks()) : null)
                    .build();
        }).toList();
    }

    @Override
    @Transactional
    public AssignmentPortalDto submitAssignment(Long assignmentId, SubmitAssignmentRequest request, CustomUserDetails userDetails) {
        Student student = studentResolver.requireStudent(userDetails);
        Assignment assignment = assignmentRepository.findById(assignmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Assignment not found with id: " + assignmentId));

        if (student.getBatch() == null || !assignment.getBatch().getId().equals(student.getBatch().getId())
                || !Boolean.TRUE.equals(assignment.getIsPublished())) {
            throw new BadRequestException("This assignment is not available for your batch.");
        }
        if (!Boolean.TRUE.equals(assignment.getAllowSubmission())) {
            throw new BadRequestException("Online submission is disabled for this assignment.");
        }
        if (!StringUtils.hasText(request.getSubmissionText()) && !StringUtils.hasText(request.getSubmissionUrl())) {
            throw new BadRequestException("Please enter submission notes or a link before submitting.");
        }

        AssignmentSubmission sub = assignmentSubmissionRepository.findByAssignmentIdAndStudentId(assignmentId, student.getId())
                .orElseGet(() -> {
                    AssignmentSubmission s = new AssignmentSubmission();
                    s.setAssignment(assignment);
                    s.setStudent(student);
                    return s;
                });

        sub.setSubmissionText(request.getSubmissionText());
        sub.setSubmissionUrl(request.getSubmissionUrl());
        sub.setSubmissionDate(LocalDateTime.now());
        sub.setStatus(LocalDate.now().isAfter(assignment.getDueDate()) ? AssignmentStatus.LATE : AssignmentStatus.SUBMITTED);
        assignmentSubmissionRepository.save(sub);

        return getAssignmentsForStudent(userDetails).stream()
                .filter(d -> d.getId().equals(assignmentId))
                .findFirst()
                .orElseThrow();
    }

    @Override
    @Transactional(readOnly = true)
    public List<AssignmentPortalDto> getAssignmentsForStaff(Long batchId) {
        return assignmentRepository.findAllForStaff(batchId).stream().map(a -> AssignmentPortalDto.builder()
                .id(a.getId())
                .assignmentName(a.getAssignmentName())
                .description(a.getDescription())
                .courseId(a.getCourse().getId())
                .courseName(a.getCourse().getCourseName())
                .batchId(a.getBatch().getId())
                .batchNumber(a.getBatch().getBatchNumber())
                .batchName(a.getBatch().getBatchName())
                .assignedDate(a.getAssignedDate())
                .dueDate(a.getDueDate())
                .maxMarks(a.getMaxMarks())
                .allowSubmission(a.getAllowSubmission())
                .isPublished(a.getIsPublished())
                .totalSubmissions(assignmentSubmissionRepository.findByAssignmentIdWithStudent(a.getId()).size())
                .build()).toList();
    }

    @Override
    @Transactional
    public AssignmentPortalDto createAssignment(CreateAssignmentRequest request, CustomUserDetails userDetails) {
        Course course = courseRepository.findById(request.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + request.getCourseId()));
        Batch batch = batchRepository.findById(request.getBatchId())
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + request.getBatchId()));

        Assignment assignment = new Assignment();
        assignment.setAssignmentName(request.getAssignmentName().trim());
        assignment.setDescription(request.getDescription());
        assignment.setCourse(course);
        assignment.setBatch(batch);
        assignment.setAssignedDate(request.getAssignedDate() != null ? request.getAssignedDate() : LocalDate.now());
        assignment.setDueDate(request.getDueDate());
        assignment.setMaxMarks(request.getMaxMarks() != null ? request.getMaxMarks() : new BigDecimal("100.00"));
        assignment.setAllowSubmission(request.getAllowSubmission() == null || request.getAllowSubmission());
        assignment.setIsPublished(request.getIsPublished() == null || request.getIsPublished());
        assignment.setCreatedBy(userDetails.getId());
        Assignment saved = assignmentRepository.save(assignment);

        if (Boolean.TRUE.equals(saved.getIsPublished())) {
            for (Student s : studentRepository.findByBatchId(batch.getId())) {
                notifyStudentUser(s, NotificationType.ASSIGNMENT_PUBLISHED,
                        "New Assignment: " + saved.getAssignmentName(),
                        "Due by " + saved.getDueDate() + ". Check Assignments for details.",
                        "/my-assignments", "ASSIGN_" + saved.getId() + "_" + s.getId());
            }
        }

        return AssignmentPortalDto.builder()
                .id(saved.getId())
                .assignmentName(saved.getAssignmentName())
                .description(saved.getDescription())
                .courseId(course.getId())
                .courseName(course.getCourseName())
                .batchId(batch.getId())
                .batchNumber(batch.getBatchNumber())
                .batchName(batch.getBatchName())
                .assignedDate(saved.getAssignedDate())
                .dueDate(saved.getDueDate())
                .maxMarks(saved.getMaxMarks())
                .allowSubmission(saved.getAllowSubmission())
                .isPublished(saved.getIsPublished())
                .totalSubmissions(0)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public List<GradeAssignmentRequest.SubmissionRowDto> getAssignmentSubmissions(Long assignmentId) {
        assignmentRepository.findById(assignmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Assignment not found with id: " + assignmentId));

        return assignmentSubmissionRepository.findByAssignmentIdWithStudent(assignmentId).stream()
                .map(s -> GradeAssignmentRequest.SubmissionRowDto.builder()
                        .submissionId(s.getId())
                        .assignmentId(assignmentId)
                        .studentId(s.getStudent().getId())
                        .studentCode(s.getStudent().getStudentCode())
                        .studentName(s.getStudent().getFullName())
                        .status(s.getStatus().name())
                        .submissionDate(s.getSubmissionDate())
                        .submissionText(s.getSubmissionText())
                        .submissionUrl(s.getSubmissionUrl())
                        .marks(s.getMarks())
                        .feedback(s.getFeedback() != null ? s.getFeedback() : s.getRemarks())
                        .build())
                .toList();
    }

    @Override
    @Transactional
    public GradeAssignmentRequest.SubmissionRowDto gradeSubmission(Long submissionId, GradeAssignmentRequest request, CustomUserDetails userDetails) {
        AssignmentSubmission sub = assignmentSubmissionRepository.findById(submissionId)
                .orElseThrow(() -> new ResourceNotFoundException("Submission not found with id: " + submissionId));
        sub.setMarks(request.getMarks());
        sub.setFeedback(request.getFeedback());
        sub.setRemarks(request.getFeedback());
        sub.setStatus(AssignmentStatus.EVALUATED);
        AssignmentSubmission saved = assignmentSubmissionRepository.save(sub);

        notifyStudentUser(saved.getStudent(), NotificationType.RESULT_PUBLISHED,
                "Assignment Graded: " + saved.getAssignment().getAssignmentName(),
                "You scored " + saved.getMarks() + " / " + saved.getAssignment().getMaxMarks() + ".",
                "/my-assignments", "ASSIGN_GRADE_" + saved.getId() + "_" + System.currentTimeMillis());

        return GradeAssignmentRequest.SubmissionRowDto.builder()
                .submissionId(saved.getId())
                .assignmentId(saved.getAssignment().getId())
                .studentId(saved.getStudent().getId())
                .studentCode(saved.getStudent().getStudentCode())
                .studentName(saved.getStudent().getFullName())
                .status(saved.getStatus().name())
                .submissionDate(saved.getSubmissionDate())
                .submissionText(saved.getSubmissionText())
                .submissionUrl(saved.getSubmissionUrl())
                .marks(saved.getMarks())
                .feedback(saved.getFeedback())
                .build();
    }

    // ==================== STUDENT SUPPORT TICKETS ====================

    @Override
    @Transactional(readOnly = true)
    public List<SupportTicketDto> getMySupportTickets(CustomUserDetails userDetails) {
        return getMySupportTickets(userDetails, null);
    }

    @Override
    @Transactional(readOnly = true)
    public List<SupportTicketDto> getMySupportTickets(CustomUserDetails userDetails, Long previewStudentId) {
        Optional<Student> studentOpt = studentResolver.resolveStudentOrPreview(userDetails, previewStudentId);
        if (studentOpt.isEmpty()) {
            if (studentResolver.isSuperAdmin(userDetails)) return List.of();
            studentResolver.requireStudent(userDetails);
        }
        Student student = studentOpt.get();
        return ticketRepository.findByStudentIdOrderByCreatedAtDesc(student.getId()).stream()
                .map(this::mapSupportTicket)
                .toList();
    }

    @Override
    @Transactional
    public SupportTicketDto createSupportTicket(CreateSupportTicketRequest request, CustomUserDetails userDetails) {
        Student student = studentResolver.requireStudent(userDetails);

        CourseMaterial relatedMaterial = null;
        if (request.getRelatedMaterialId() != null) {
            relatedMaterial = materialRepository.findByIdAndIsDeletedFalse(request.getRelatedMaterialId())
                    .orElse(null);
        }

        StudentSupportTicket ticket = new StudentSupportTicket();
        ticket.setTicketNumber("SUP-" + Long.toString(System.currentTimeMillis(), 36).toUpperCase(Locale.ROOT));
        ticket.setStudent(student);
        ticket.setCategory(request.getCategory() != null ? request.getCategory() : SupportTicketCategory.DOUBT);
        ticket.setSubject(request.getSubject().trim());
        ticket.setDescription(request.getDescription().trim());
        ticket.setRelatedMaterial(relatedMaterial);
        ticket.setPriority(request.getPriority() != null ? request.getPriority() : NotificationPriority.NORMAL);
        ticket.setStatus(SupportTicketStatus.OPEN);
        StudentSupportTicket saved = ticketRepository.save(ticket);

        // Notify Super Admins / Admins about incoming student support request
        try {
            for (User u : userRepository.findAll()) {
                if (Boolean.TRUE.equals(u.getActive()) && u.getRoles() != null && u.getRoles().stream()
                        .anyMatch(r -> "SUPER_ADMIN".equals(r.getRoleName()) || "ADMIN".equals(r.getRoleName()))) {
                    String key = "SUP_NEW_" + saved.getId() + "_" + u.getId();
                    if (!notificationRepository.existsByIdempotencyKey(key)) {
                        Notification n = Notification.builder()
                                .recipient(u)
                                .student(student)
                                .type(NotificationType.GENERAL_ANNOUNCEMENT)
                                .title("New Support Request: " + saved.getTicketNumber())
                                .message(student.getFullName() + " (" + student.getStudentCode() + "): " + saved.getSubject())
                                .priority(NotificationPriority.NORMAL)
                                .isRead(false)
                                .actionUrl("/support-desk")
                                .idempotencyKey(key)
                                .build();
                        notificationRepository.save(n);
                    }
                }
            }
        } catch (Exception e) {
            log.warn("Fail-safe: Could not notify admins for support ticket {}: {}", saved.getId(), e.getMessage());
        }

        return mapSupportTicket(saved);
    }

    @Override
    @Transactional
    public SupportTicketDto replyAsStudent(Long ticketId, ReplySupportTicketRequest request, CustomUserDetails userDetails) {
        Student student = studentResolver.requireStudent(userDetails);
        StudentSupportTicket ticket = ticketRepository.findByIdAndStudentId(ticketId, student.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Support ticket not found for your account: " + ticketId));

        User user = userRepository.findById(userDetails.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User account not found"));

        StudentSupportReply reply = new StudentSupportReply();
        reply.setTicket(ticket);
        reply.setResponder(user);
        reply.setResponderRole("STUDENT");
        reply.setMessage(request.getMessage().trim());
        replyRepository.save(reply);

        if (ticket.getStatus() == SupportTicketStatus.RESOLVED || ticket.getStatus() == SupportTicketStatus.CLOSED) {
            ticket.setStatus(SupportTicketStatus.OPEN);
            ticketRepository.save(ticket);
        }

        return mapSupportTicket(ticket);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<SupportTicketDto> getAllTicketsForStaff(SupportTicketStatus status, Pageable pageable) {
        return ticketRepository.findAllForStaff(status, pageable).map(this::mapSupportTicket);
    }

    @Override
    @Transactional
    public SupportTicketDto replyAsStaff(Long ticketId, ReplySupportTicketRequest request, CustomUserDetails userDetails) {
        StudentSupportTicket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Support ticket not found with id: " + ticketId));
        User staffUser = userRepository.findById(userDetails.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Staff user account not found"));

        String roleLabel = staffUser.getRoles() != null && !staffUser.getRoles().isEmpty()
                ? staffUser.getRoles().iterator().next().getRoleName()
                : "STAFF";

        StudentSupportReply reply = new StudentSupportReply();
        reply.setTicket(ticket);
        reply.setResponder(staffUser);
        reply.setResponderRole(roleLabel);
        reply.setMessage(request.getMessage().trim());
        replyRepository.save(reply);

        if (request.getUpdateStatus() != null) {
            ticket.setStatus(request.getUpdateStatus());
            if (request.getUpdateStatus() == SupportTicketStatus.RESOLVED || request.getUpdateStatus() == SupportTicketStatus.CLOSED) {
                ticket.setResolvedBy(staffUser.getId());
                ticket.setResolvedAt(LocalDateTime.now());
            }
        } else if (ticket.getStatus() == SupportTicketStatus.OPEN) {
            ticket.setStatus(SupportTicketStatus.IN_PROGRESS);
        }
        ticketRepository.save(ticket);

        notifyStudentUser(ticket.getStudent(), NotificationType.SUPPORT_TICKET_REPLY,
                "Support Reply (" + ticket.getTicketNumber() + ")",
                "Response added to '" + ticket.getSubject() + "'.",
                "/support", "SUP_REPLY_" + ticket.getId() + "_" + System.currentTimeMillis());

        return mapSupportTicket(ticket);
    }

    // ==================== MAPPERS & HELPERS ====================

    private ClassSessionDto mapClassSession(BatchClassSession s) {
        return ClassSessionDto.builder()
                .id(s.getId())
                .courseId(s.getCourse().getId())
                .courseName(s.getCourse().getCourseName())
                .batchId(s.getBatch().getId())
                .batchNumber(s.getBatch().getBatchNumber())
                .batchName(s.getBatch().getBatchName())
                .topic(s.getTopic())
                .description(s.getDescription())
                .sessionDate(s.getSessionDate())
                .startTime(s.getStartTime())
                .endTime(s.getEndTime())
                .trainerName(s.getTrainerName())
                .meetingUrl(s.getMeetingUrl())
                .status(s.getStatus())
                .build();
    }

    private SupportTicketDto mapSupportTicket(StudentSupportTicket t) {
        List<SupportTicketDto.ReplyDto> replies = replyRepository.findByTicketIdWithResponder(t.getId()).stream()
                .map(r -> SupportTicketDto.ReplyDto.builder()
                        .id(r.getId())
                        .responderUserId(r.getResponder().getId())
                        .responderName(r.getResponder().getFullName())
                        .responderRole(r.getResponderRole())
                        .message(r.getMessage())
                        .createdAt(r.getCreatedAt())
                        .build())
                .toList();

        return SupportTicketDto.builder()
                .id(t.getId())
                .ticketNumber(t.getTicketNumber())
                .studentId(t.getStudent().getId())
                .studentCode(t.getStudent().getStudentCode())
                .studentName(t.getStudent().getFullName())
                .category(t.getCategory())
                .subject(t.getSubject())
                .description(t.getDescription())
                .relatedMaterialId(t.getRelatedMaterial() != null ? t.getRelatedMaterial().getId() : null)
                .relatedMaterialTitle(t.getRelatedMaterial() != null ? t.getRelatedMaterial().getTitle() : null)
                .status(t.getStatus())
                .priority(t.getPriority())
                .createdAt(t.getCreatedAt())
                .updatedAt(t.getUpdatedAt())
                .resolvedAt(t.getResolvedAt())
                .replies(replies)
                .build();
    }

    private void notifyStudentUser(Student student, NotificationType type, String title, String message, String actionUrl, String idempotencyKey) {
        if (student == null || student.getUser() == null) return;
        try {
            if (notificationRepository.existsByIdempotencyKey(idempotencyKey)) return;
            Notification n = Notification.builder()
                    .recipient(student.getUser())
                    .student(student)
                    .type(type)
                    .title(title.length() > 145 ? title.substring(0, 145) : title)
                    .message(message)
                    .priority(NotificationPriority.NORMAL)
                    .isRead(false)
                    .actionUrl(actionUrl)
                    .idempotencyKey(idempotencyKey)
                    .build();
            notificationRepository.save(n);
        } catch (Exception e) {
            log.warn("Fail-safe notification skip: {}", e.getMessage());
        }
    }
}

