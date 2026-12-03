package com.rbg.institute.service;

import com.rbg.institute.dto.notification.FeeReminderDto;
import com.rbg.institute.dto.notification.LowAttendanceAlertDto;
import com.rbg.institute.dto.notification.NotificationDto;
import com.rbg.institute.dto.notification.UnreadCountDto;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface NotificationService {

    Page<NotificationDto> getUserNotifications(Long userId, Boolean unreadOnly, Pageable pageable);

    UnreadCountDto getUnreadCount(Long userId);

    NotificationDto markAsRead(Long notificationId, Long userId);

    int markAllAsRead(Long userId);

    List<NotificationDto> getRecentNotifications(Long userId);

    List<FeeReminderDto> getPendingFeeReminders();

    void sendFeeReminder(Long studentFeeId, Long triggeredByUserId, String customMessage);

    List<LowAttendanceAlertDto> getLowAttendanceStudents();

    void sendLowAttendanceAlert(Long studentId, Long triggeredByUserId, String customMessage);

    // Fail-safe event hooks
    void notifyPaymentReceived(Long paymentId);

    void notifyExamPublished(Long examId);

    void notifyResultsPublished(Long examId);
}
