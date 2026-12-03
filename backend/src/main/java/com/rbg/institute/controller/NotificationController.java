package com.rbg.institute.controller;

import com.rbg.institute.dto.ApiResponse;
import com.rbg.institute.dto.notification.*;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.NotificationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    @PreAuthorize("hasAuthority('NOTIFICATION_VIEW')")
    public ResponseEntity<ApiResponse<Page<NotificationDto>>> getUserNotifications(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam(required = false) Boolean unreadOnly,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        Pageable pageable = PageRequest.of(page, size);
        Page<NotificationDto> result = notificationService.getUserNotifications(userDetails.getId(), unreadOnly, pageable);
        return ResponseEntity.ok(ApiResponse.success(result));
    }

    @GetMapping("/unread-count")
    @PreAuthorize("hasAuthority('NOTIFICATION_VIEW')")
    public ResponseEntity<ApiResponse<UnreadCountDto>> getUnreadCount(
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        UnreadCountDto result = notificationService.getUnreadCount(userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success(result));
    }

    @GetMapping("/recent")
    @PreAuthorize("hasAuthority('NOTIFICATION_VIEW')")
    public ResponseEntity<ApiResponse<List<NotificationDto>>> getRecentNotifications(
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        List<NotificationDto> result = notificationService.getRecentNotifications(userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success(result));
    }

    @PatchMapping("/{id}/read")
    @PreAuthorize("hasAuthority('NOTIFICATION_VIEW')")
    public ResponseEntity<ApiResponse<NotificationDto>> markAsRead(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        NotificationDto result = notificationService.markAsRead(id, userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success("Notification marked as read", result));
    }

    @PatchMapping("/read-all")
    @PreAuthorize("hasAuthority('NOTIFICATION_VIEW')")
    public ResponseEntity<ApiResponse<Integer>> markAllAsRead(
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        int updated = notificationService.markAllAsRead(userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success("All notifications marked as read", updated));
    }

    @GetMapping("/fee-reminders")
    @PreAuthorize("hasAnyAuthority('NOTIFICATION_MANAGE', 'FEE_VIEW')")
    public ResponseEntity<ApiResponse<List<FeeReminderDto>>> getPendingFeeReminders() {
        List<FeeReminderDto> result = notificationService.getPendingFeeReminders();
        return ResponseEntity.ok(ApiResponse.success(result));
    }

    @PostMapping("/fee-reminders/send")
    @PreAuthorize("hasAnyAuthority('NOTIFICATION_MANAGE', 'FEE_UPDATE')")
    public ResponseEntity<ApiResponse<Void>> sendFeeReminder(
            @Valid @RequestBody SendFeeReminderRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        notificationService.sendFeeReminder(request.getStudentFeeId(), userDetails.getId(), request.getCustomMessage());
        return ResponseEntity.ok(ApiResponse.success("Fee reminder sent successfully", null));
    }

    @GetMapping("/low-attendance")
    @PreAuthorize("hasAnyAuthority('NOTIFICATION_MANAGE', 'ATTENDANCE_VIEW')")
    public ResponseEntity<ApiResponse<List<LowAttendanceAlertDto>>> getLowAttendanceStudents() {
        List<LowAttendanceAlertDto> result = notificationService.getLowAttendanceStudents();
        return ResponseEntity.ok(ApiResponse.success(result));
    }

    @PostMapping("/low-attendance/send")
    @PreAuthorize("hasAnyAuthority('NOTIFICATION_MANAGE', 'ATTENDANCE_CREATE')")
    public ResponseEntity<ApiResponse<Void>> sendLowAttendanceAlert(
            @Valid @RequestBody SendLowAttendanceAlertRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        notificationService.sendLowAttendanceAlert(request.getStudentId(), userDetails.getId(), request.getCustomMessage());
        return ResponseEntity.ok(ApiResponse.success("Low attendance alert sent successfully", null));
    }
}
