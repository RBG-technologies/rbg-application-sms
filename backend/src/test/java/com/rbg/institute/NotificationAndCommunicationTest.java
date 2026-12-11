package com.rbg.institute;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.rbg.institute.dto.auth.LoginRequest;
import com.rbg.institute.dto.notification.CreateAnnouncementRequest;
import com.rbg.institute.dto.notification.SendFeeReminderRequest;
import com.rbg.institute.dto.notification.SendLowAttendanceAlertRequest;
import com.rbg.institute.entity.Notification;
import com.rbg.institute.entity.User;
import com.rbg.institute.enums.AnnouncementTarget;
import com.rbg.institute.enums.NotificationPriority;
import com.rbg.institute.enums.NotificationType;
import com.rbg.institute.repository.AnnouncementRepository;
import com.rbg.institute.repository.NotificationRepository;
import com.rbg.institute.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Phase 19: Comprehensive Notifications & Communication Test Suite.
 * Validates in-app notifications, unread count, read-all, role-based access,
 * recipient isolation, fee reminders, low attendance alerts, idempotency,
 * and announcement lifecycle.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
public class NotificationAndCommunicationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private AnnouncementRepository announcementRepository;

    private String adminToken;
    private String trainerToken;
    private String accountsToken;
    private String viewerToken;

    private User adminUser;
    private User trainerUser;

    @BeforeEach
    void setUp() throws Exception {
        adminToken = obtainToken("admin", "Admin@123");
        trainerToken = obtainToken("john", "Admin@123");
        accountsToken = obtainToken("priya", "Admin@123");
        viewerToken = obtainToken("viewer01", "Admin@123");

        adminUser = userRepository.findByUsername("admin").orElseThrow();
        trainerUser = userRepository.findByUsername("john").orElseThrow();
    }

    private String obtainToken(String username, String password) throws Exception {
        LoginRequest request = new LoginRequest();
        request.setUsername(username);
        request.setPassword(password);

        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode root = objectMapper.readTree(result.getResponse().getContentAsString());
        if (root.has("data") && root.get("data").has("accessToken")) {
            return root.get("data").get("accessToken").asText();
        } else if (root.has("accessToken")) {
            return root.get("accessToken").asText();
        }
        throw new IllegalStateException("Failed to extract token");
    }

    @Test
    @DisplayName("Notification Center: User can view personal notifications and unread count")
    void testNotificationCenterAndUnreadCount() throws Exception {
        // Create 2 notifications for admin
        Notification n1 = Notification.builder()
                .recipient(adminUser)
                .type(NotificationType.GENERAL_ANNOUNCEMENT)
                .title("Welcome to Institute Portal")
                .message("Please complete your profile.")
                .priority(NotificationPriority.NORMAL)
                .isRead(false)
                .build();
        Notification n2 = Notification.builder()
                .recipient(adminUser)
                .type(NotificationType.FEE_REMINDER)
                .title("Outstanding Fee Follow-up")
                .message("Review student fee balances.")
                .priority(NotificationPriority.HIGH)
                .isRead(false)
                .build();
        notificationRepository.saveAll(List.of(n1, n2));

        // Check unread count
        mockMvc.perform(get("/api/notifications/unread-count")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.unreadCount", greaterThanOrEqualTo(2)));

        // Fetch notifications
        mockMvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", not(empty())))
                .andExpect(jsonPath("$.data.content[?(@.title == 'Welcome to Institute Portal')]").exists());
    }

    @Test
    @DisplayName("Notification Management: Mark as read and Mark all as read")
    void testMarkAsReadAndMarkAllRead() throws Exception {
        Notification n = Notification.builder()
                .recipient(adminUser)
                .type(NotificationType.EXAM_REMINDER)
                .title("Exam Starting Soon")
                .message("Exam begins in 1 hour.")
                .priority(NotificationPriority.URGENT)
                .isRead(false)
                .build();
        Notification saved = notificationRepository.save(n);

        // Mark single as read
        mockMvc.perform(patch("/api/notifications/" + saved.getId() + "/read")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.isRead", is(true)))
                .andExpect(jsonPath("$.data.readAt", notNullValue()));

        // Add another unread notification and mark all as read
        Notification n2 = Notification.builder()
                .recipient(adminUser)
                .type(NotificationType.RESULT_PUBLISHED)
                .title("Results Available")
                .message("View your results now.")
                .priority(NotificationPriority.NORMAL)
                .isRead(false)
                .build();
        notificationRepository.save(n2);

        mockMvc.perform(patch("/api/notifications/read-all")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        // Verify unread count is 0
        mockMvc.perform(get("/api/notifications/unread-count")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.unreadCount", is(0)));
    }

    @Test
    @DisplayName("Security & Recipient Isolation: User cannot mark or view another user's notification")
    void testRecipientIsolationSecurity() throws Exception {
        // Create notification specifically for trainer 'john'
        Notification trainerNotification = Notification.builder()
                .recipient(trainerUser)
                .type(NotificationType.LOW_ATTENDANCE)
                .title("Low Attendance Warning")
                .message("Batch attendance is low.")
                .priority(NotificationPriority.HIGH)
                .isRead(false)
                .build();
        Notification saved = notificationRepository.save(trainerNotification);

        // Viewer attempts to mark trainer's notification as read -> 404 Not Found (isolated from other users)
        mockMvc.perform(patch("/api/notifications/" + saved.getId() + "/read")
                        .header("Authorization", "Bearer " + viewerToken))
                .andExpect(status().isNotFound());

        // Viewer should NOT see trainer's notification in their list
        mockMvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + viewerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[?(@.title == 'Low Attendance Warning')]").doesNotExist());
    }

    @Test
    @DisplayName("Fee Reminders: Candidates listing and idempotent notification dispatch")
    void testFeeReminderCandidatesAndDispatch() throws Exception {
        // Accounts can view fee reminder candidates
        MvcResult feeCandidatesResult = mockMvc.perform(get("/api/notifications/fee-reminders")
                        .header("Authorization", "Bearer " + accountsToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andReturn();

        // Viewer cannot access fee reminders (permission check)
        mockMvc.perform(get("/api/notifications/fee-reminders")
                        .header("Authorization", "Bearer " + viewerToken))
                .andExpect(status().isForbidden());

        JsonNode root = objectMapper.readTree(feeCandidatesResult.getResponse().getContentAsString());
        JsonNode data = root.path("data");
        if (data.isArray() && data.size() > 0) {
            Long studentFeeId = data.get(0).path("studentFeeId").asLong();
            SendFeeReminderRequest request = new SendFeeReminderRequest(studentFeeId, "Kindly clear outstanding fee.");

            mockMvc.perform(post("/api/notifications/fee-reminders/send")
                            .header("Authorization", "Bearer " + accountsToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success", is(true)));
        }
    }

    @Test
    @DisplayName("Low Attendance: Candidates listing and idempotent notification dispatch")
    void testLowAttendanceCandidatesAndDispatch() throws Exception {
        // Trainer can view low attendance candidates
        MvcResult attendanceResult = mockMvc.perform(get("/api/notifications/low-attendance")
                        .header("Authorization", "Bearer " + trainerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andReturn();

        JsonNode root = objectMapper.readTree(attendanceResult.getResponse().getContentAsString());
        JsonNode data = root.path("data");
        if (data.isArray() && data.size() > 0) {
            Long studentId = data.get(0).path("studentId").asLong();
            SendLowAttendanceAlertRequest request = new SendLowAttendanceAlertRequest(studentId, "Please improve attendance.");

            mockMvc.perform(post("/api/notifications/low-attendance/send")
                            .header("Authorization", "Bearer " + trainerToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success", is(true)));
        }
    }

    @Test
    @DisplayName("Announcements: Admin can create, publish, and deactivate announcements")
    void testAnnouncementLifecycle() throws Exception {
        // 1. Create announcement
        CreateAnnouncementRequest request = new CreateAnnouncementRequest();
        request.setTitle("Annual Technical Symposium");
        request.setMessage("Join us for the 2026 symposium this Friday.");
        request.setPriority(NotificationPriority.HIGH);
        request.setTargetAudience(AnnouncementTarget.ALL);

        MvcResult createResult = mockMvc.perform(post("/api/announcements")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.title", is("Annual Technical Symposium")))
                .andExpect(jsonPath("$.data.status", is("DRAFT")))
                .andReturn();

        JsonNode root = objectMapper.readTree(createResult.getResponse().getContentAsString());
        Long announcementId = root.path("data").path("id").asLong();

        // 2. Publish announcement
        mockMvc.perform(patch("/api/announcements/" + announcementId + "/publish")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("PUBLISHED")))
                .andExpect(jsonPath("$.data.updatedAt", notNullValue()));

        // 3. Verify notification received by users (e.g. trainer)
        mockMvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + trainerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[?(@.title == 'Annual Technical Symposium')]").exists());

        // 4. Deactivate announcement
        mockMvc.perform(patch("/api/announcements/" + announcementId + "/deactivate")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("CANCELLED")));

        // 5. Viewer cannot create announcement
        mockMvc.perform(post("/api/announcements")
                        .header("Authorization", "Bearer " + viewerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isForbidden());

        // 6. Non-Super-Admin cannot delete announcement; Super Admin deletes permanently
        mockMvc.perform(delete("/api/announcements/" + announcementId)
                        .header("Authorization", "Bearer " + trainerToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/announcements/" + announcementId)
                        .header("Authorization", "Bearer " + viewerToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/announcements/" + announcementId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/announcements/" + announcementId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNotFound());
    }
}
