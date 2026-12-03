package com.rbg.institute.service.impl;

import com.rbg.institute.dto.notification.FeeReminderDto;
import com.rbg.institute.dto.notification.LowAttendanceAlertDto;
import com.rbg.institute.dto.notification.NotificationDto;
import com.rbg.institute.dto.notification.UnreadCountDto;
import com.rbg.institute.entity.*;
import com.rbg.institute.enums.*;
import com.rbg.institute.exception.ResourceNotFoundException;
import com.rbg.institute.repository.*;
import com.rbg.institute.service.AuditService;
import com.rbg.institute.service.NotificationService;
import com.rbg.institute.service.SystemSettingService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationServiceImpl implements NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final StudentFeeRepository studentFeeRepository;
    private final AttendanceRepository attendanceRepository;
    private final OnlineExamRepository onlineExamRepository;
    private final ExamAttemptRepository examAttemptRepository;
    private final PaymentRepository paymentRepository;
    private final SystemSettingService systemSettingService;
    private final AuditService auditService;

    @Override
    @Transactional(readOnly = true)
    public Page<NotificationDto> getUserNotifications(Long userId, Boolean unreadOnly, Pageable pageable) {
        Page<Notification> page = (unreadOnly != null && unreadOnly)
                ? notificationRepository.findByRecipientIdAndIsReadFalseOrderByCreatedAtDesc(userId, pageable)
                : notificationRepository.findByRecipientIdOrderByCreatedAtDesc(userId, pageable);

        return page.map(this::mapToDto);
    }

    @Override
    @Transactional(readOnly = true)
    public UnreadCountDto getUnreadCount(Long userId) {
        long count = notificationRepository.countUnreadByRecipientId(userId);
        return new UnreadCountDto(count);
    }

    @Override
    @Transactional
    public NotificationDto markAsRead(Long notificationId, Long userId) {
        Notification notification = notificationRepository.findByIdAndRecipientId(notificationId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found for current user with id: " + notificationId));

        if (!Boolean.TRUE.equals(notification.getIsRead())) {
            notification.setIsRead(true);
            notification.setReadAt(LocalDateTime.now());
            notificationRepository.save(notification);
        }

        return mapToDto(notification);
    }

    @Override
    @Transactional
    public int markAllAsRead(Long userId) {
        return notificationRepository.markAllAsRead(userId);
    }

    @Override
    @Transactional(readOnly = true)
    public List<NotificationDto> getRecentNotifications(Long userId) {
        return notificationRepository.findTop5ByRecipientIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<FeeReminderDto> getPendingFeeReminders() {
        List<FeeReminderDto> results = new ArrayList<>();
        List<StudentFee> allFees = studentFeeRepository.findAll();

        LocalDate today = LocalDate.now();

        for (StudentFee fee : allFees) {
            if (fee.getStatus() != FeeStatus.CANCELLED && fee.getStatus() != FeeStatus.PAID
                    && fee.getBalanceAmount() != null && fee.getBalanceAmount().compareTo(BigDecimal.ZERO) > 0) {

                Student student = fee.getStudent();
                String idempotencyKey = "FEE_REMINDER_" + fee.getId() + "_" + today;
                boolean alreadySentToday = notificationRepository.existsByIdempotencyKey(idempotencyKey);

                results.add(FeeReminderDto.builder()
                        .studentFeeId(fee.getId())
                        .studentId(student != null ? student.getId() : null)
                        .studentCode(student != null ? student.getStudentCode() : "—")
                        .studentName(student != null ? student.getFullName() : "—")
                        .courseName(fee.getCourse() != null ? fee.getCourse().getCourseName() : (student != null && student.getBatch() != null ? student.getBatch().getCourse().getCourseName() : "—"))
                        .batchName(fee.getBatch() != null ? fee.getBatch().getBatchName() : (student != null && student.getBatch() != null ? student.getBatch().getBatchName() : "—"))
                        .finalAmount(fee.getFinalAmount())
                        .paidAmount(fee.getPaidAmount())
                        .balanceAmount(fee.getBalanceAmount())
                        .feeStatus(fee.getStatus() != null ? fee.getStatus().name() : "PENDING")
                        .reminderSentToday(alreadySentToday)
                        .build());
            }
        }

        return results;
    }

    @Override
    @Transactional
    public void sendFeeReminder(Long studentFeeId, Long triggeredByUserId, String customMessage) {
        StudentFee fee = studentFeeRepository.findById(studentFeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Student fee record not found: " + studentFeeId));

        Student student = fee.getStudent();
        if (student == null) {
            throw new IllegalArgumentException("Cannot send fee reminder: student record not attached to fee");
        }

        LocalDate today = LocalDate.now();
        String idempotencyKey = "FEE_REMINDER_" + fee.getId() + "_" + today;

        if (notificationRepository.existsByIdempotencyKey(idempotencyKey)) {
            log.info("Fee reminder already sent today for fee id: {}", studentFeeId);
            return;
        }

        // Determine recipient: student's user account if linked, or triggered user
        User recipient = student.getUser();
        if (recipient == null) {
            recipient = userRepository.findById(triggeredByUserId)
                    .orElseThrow(() -> new ResourceNotFoundException("Triggering user not found: " + triggeredByUserId));
        }

        String message = customMessage != null && !customMessage.isBlank()
                ? customMessage
                : String.format("Fee Reminder: You have an outstanding tuition balance of ₹%s for %s. Please settle your dues at the accounts office.",
                fee.getBalanceAmount(), fee.getCourse() != null ? fee.getCourse().getCourseName() : "your course");

        Notification notification = new Notification();
        notification.setRecipient(recipient);
        notification.setStudent(student);
        notification.setType(NotificationType.FEE_REMINDER);
        notification.setTitle("Tuition Fee Reminder — Outstanding Balance ₹" + fee.getBalanceAmount());
        notification.setMessage(message);
        notification.setPriority(NotificationPriority.HIGH);
        notification.setActionUrl("/my-fees");
        notification.setReferenceType("STUDENT_FEE");
        notification.setReferenceId(fee.getId());
        notification.setIdempotencyKey(idempotencyKey);
        notification.setCreatedAt(LocalDateTime.now());

        notificationRepository.save(notification);

        auditService.logEvent(triggeredByUserId, "FEE_REMINDER_SENT", "Notification",
                notification.getId().toString(), null, "Sent reminder to " + student.getStudentCode() + " for ₹" + fee.getBalanceAmount(), null);
    }

    @Override
    @Transactional(readOnly = true)
    public List<LowAttendanceAlertDto> getLowAttendanceStudents() {
        double threshold = systemSettingService.getDoubleSetting("attendance.minimum_percentage", 75.0);

        List<Object[]> rows = attendanceRepository.aggregateStudentAttendanceSummary(null, null, null, null);
        List<LowAttendanceAlertDto> alerts = new ArrayList<>();

        for (Object[] r : rows) {
            Long studentId = ((Number) r[0]).longValue();
            String studentCode = (String) r[1];
            String fullName = (String) r[2];
            String courseName = (String) r[3];
            Integer batchNumber = ((Number) r[4]).intValue();
            long present = ((Number) r[5]).longValue();
            long absent = ((Number) r[6]).longValue();

            long totalDays = present + absent;
            double percentage = totalDays > 0 ? (present * 100.0) / totalDays : 100.0;

            if (percentage < threshold) {
                String idempotencyKey = "LOW_ATTENDANCE_" + studentId + "_" + LocalDate.now().getYear() + "_" + LocalDate.now().getMonthValue();
                boolean recentlySent = notificationRepository.existsByIdempotencyKey(idempotencyKey);

                alerts.add(LowAttendanceAlertDto.builder()
                        .studentId(studentId)
                        .studentCode(studentCode)
                        .studentName(fullName)
                        .batchNumber(batchNumber)
                        .courseName(courseName)
                        .currentPercentage(Math.round(percentage * 10.0) / 10.0)
                        .requiredPercentage(threshold)
                        .presentCount(present)
                        .absentCount(absent)
                        .alertSentRecently(recentlySent)
                        .build());
            }
        }

        return alerts;
    }

    @Override
    @Transactional
    public void sendLowAttendanceAlert(Long studentId, Long triggeredByUserId, String customMessage) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + studentId));

        double threshold = systemSettingService.getDoubleSetting("attendance.minimum_percentage", 75.0);

        String idempotencyKey = "LOW_ATTENDANCE_" + studentId + "_" + LocalDate.now().getYear() + "_" + LocalDate.now().getMonthValue();

        User recipient = student.getUser();
        if (recipient == null) {
            recipient = userRepository.findById(triggeredByUserId)
                    .orElseThrow(() -> new ResourceNotFoundException("User not found: " + triggeredByUserId));
        }

        String msg = customMessage != null && !customMessage.isBlank()
                ? customMessage
                : String.format("Attendance Alert: Your attendance in Batch #%s is currently below the required %.0f%% threshold. Regular attendance is required for exam and placement clearance.",
                student.getBatch() != null ? student.getBatch().getBatchNumber() : "", threshold);

        Notification notification = new Notification();
        notification.setRecipient(recipient);
        notification.setStudent(student);
        notification.setType(NotificationType.LOW_ATTENDANCE);
        notification.setTitle("Low Attendance Warning — Action Required");
        notification.setMessage(msg);
        notification.setPriority(NotificationPriority.HIGH);
        notification.setActionUrl("/attendance");
        notification.setReferenceType("STUDENT");
        notification.setReferenceId(student.getId());
        notification.setIdempotencyKey(idempotencyKey);
        notification.setCreatedAt(LocalDateTime.now());

        notificationRepository.save(notification);

        auditService.logEvent(triggeredByUserId, "LOW_ATTENDANCE_ALERT_SENT", "Notification",
                notification.getId().toString(), null, "Sent attendance alert for student " + student.getStudentCode(), null);
    }

    @Override
    public void notifyPaymentReceived(Long paymentId) {
        try {
            Payment payment = paymentRepository.findById(paymentId).orElse(null);
            if (payment == null || payment.getStudent() == null) return;

            Student student = payment.getStudent();
            User recipient = student.getUser();
            if (recipient == null) return;

            String idempotencyKey = "PAYMENT_NOTIF_" + paymentId;
            if (notificationRepository.existsByIdempotencyKey(idempotencyKey)) return;

            Notification n = new Notification();
            n.setRecipient(recipient);
            n.setStudent(student);
            n.setType(NotificationType.PAYMENT_RECEIVED);
            n.setTitle("Tuition Payment Received: Receipt #" + payment.getReceiptNumber());
            n.setMessage(String.format("Payment of ₹%s received successfully. Remaining balance: ₹%s.",
                    payment.getAmount(), payment.getRemainingBalance()));
            n.setPriority(NotificationPriority.NORMAL);
            n.setActionUrl("/payments/" + paymentId + "/receipt");
            n.setReferenceType("PAYMENT");
            n.setReferenceId(paymentId);
            n.setIdempotencyKey(idempotencyKey);
            n.setCreatedAt(LocalDateTime.now());

            notificationRepository.save(n);
        } catch (Exception e) {
            log.warn("Fail-safe: Failed to send payment received notification: {}", e.getMessage());
        }
    }

    @Override
    public void notifyExamPublished(Long examId) {
        try {
            OnlineExam exam = onlineExamRepository.findById(examId).orElse(null);
            if (exam == null || exam.getBatch() == null) return;

            List<Student> students = studentRepository.findByBatchId(exam.getBatch().getId());
            for (Student s : students) {
                if (s.getUser() != null) {
                    String idempotencyKey = "EXAM_PUB_" + examId + "_STUDENT_" + s.getId();
                    if (!notificationRepository.existsByIdempotencyKey(idempotencyKey)) {
                        Notification n = new Notification();
                        n.setRecipient(s.getUser());
                        n.setStudent(s);
                        n.setType(NotificationType.EXAM_PUBLISHED);
                        n.setTitle("New Exam Published: " + exam.getExamName());
                        n.setMessage(String.format("Online exam '%s' is now available for Batch #%s. Max marks: %s. Passing: %s.",
                                exam.getExamName(), exam.getBatch().getBatchNumber(), exam.getMaxMarks(), exam.getPassingMarks()));
                        n.setPriority(NotificationPriority.HIGH);
                        n.setActionUrl("/my-exams");
                        n.setReferenceType("ONLINE_EXAM");
                        n.setReferenceId(examId);
                        n.setIdempotencyKey(idempotencyKey);
                        n.setCreatedAt(LocalDateTime.now());
                        notificationRepository.save(n);
                    }
                }
            }
        } catch (Exception e) {
            log.warn("Fail-safe: Failed to send exam published notifications: {}", e.getMessage());
        }
    }

    @Override
    public void notifyResultsPublished(Long examId) {
        try {
            OnlineExam exam = onlineExamRepository.findById(examId).orElse(null);
            if (exam == null) return;

            List<ExamAttempt> attempts = examAttemptRepository.findByOnlineExamId(examId);
            for (ExamAttempt attempt : attempts) {
                Student s = attempt.getStudent();
                if (s != null && s.getUser() != null) {
                    String idempotencyKey = "RESULT_PUB_" + examId + "_ATTEMPT_" + attempt.getId();
                    if (!notificationRepository.existsByIdempotencyKey(idempotencyKey)) {
                        Notification n = new Notification();
                        n.setRecipient(s.getUser());
                        n.setStudent(s);
                        n.setType(NotificationType.RESULT_PUBLISHED);
                        n.setTitle("Exam Results Published: " + exam.getExamName());
                        n.setMessage(String.format("Results for '%s' are now published. Your score: %.1f%% (%s).",
                                exam.getExamName(), attempt.getPercentage() != null ? attempt.getPercentage() : 0.0, attempt.getResult()));
                        n.setPriority(NotificationPriority.NORMAL);
                        n.setActionUrl("/my-results");
                        n.setReferenceType("EXAM_ATTEMPT");
                        n.setReferenceId(attempt.getId());
                        n.setIdempotencyKey(idempotencyKey);
                        n.setCreatedAt(LocalDateTime.now());
                        notificationRepository.save(n);
                    }
                }
            }
        } catch (Exception e) {
            log.warn("Fail-safe: Failed to send result published notifications: {}", e.getMessage());
        }
    }

    private NotificationDto mapToDto(Notification n) {
        return NotificationDto.builder()
                .id(n.getId())
                .recipientUserId(n.getRecipient() != null ? n.getRecipient().getId() : null)
                .studentId(n.getStudent() != null ? n.getStudent().getId() : null)
                .studentCode(n.getStudent() != null ? n.getStudent().getStudentCode() : null)
                .studentName(n.getStudent() != null ? n.getStudent().getFullName() : null)
                .type(n.getType())
                .title(n.getTitle())
                .message(n.getMessage())
                .priority(n.getPriority())
                .isRead(n.getIsRead())
                .actionUrl(n.getActionUrl())
                .referenceType(n.getReferenceType())
                .referenceId(n.getReferenceId())
                .createdAt(n.getCreatedAt())
                .readAt(n.getReadAt())
                .build();
    }
}
