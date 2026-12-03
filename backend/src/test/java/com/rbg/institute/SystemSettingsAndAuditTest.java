package com.rbg.institute;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.rbg.institute.dto.auth.LoginRequest;
import com.rbg.institute.dto.setting.UpdateSettingRequest;
import com.rbg.institute.entity.*;
import com.rbg.institute.enums.*;
import com.rbg.institute.repository.*;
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

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
class SystemSettingsAndAuditTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private SystemSettingRepository systemSettingRepository;

    @Autowired
    private AuditLogRepository auditLogRepository;

    @Autowired
    private CourseRepository courseRepository;

    @Autowired
    private BatchRepository batchRepository;

    @Autowired
    private StudentRepository studentRepository;

    @Autowired
    private AttendanceRepository attendanceRepository;

    private String adminToken;

    @BeforeEach
    void setUp() throws Exception {
        // Authenticate as Admin
        LoginRequest loginRequest = new LoginRequest("admin", "Admin@123");
        MvcResult authResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andReturn();

        String responseBody = authResult.getResponse().getContentAsString();
        adminToken = objectMapper.readTree(responseBody).path("data").path("accessToken").asText();
    }

    @Test
    @DisplayName("Should load all system settings and grouped settings")
    void shouldLoadSettings() throws Exception {
        mockMvc.perform(get("/api/settings")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data", hasSize(greaterThanOrEqualTo(5))))
                .andExpect(jsonPath("$.data[?(@.settingKey == 'attendance.minimum_percentage')]").exists())
                .andExpect(jsonPath("$.data[?(@.settingKey == 'exam.minimum_percentage')]").exists());

        mockMvc.perform(get("/api/settings/grouped")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.Attendance").exists())
                .andExpect(jsonPath("$.data.Exams").exists())
                .andExpect(jsonPath("$.data.Institute").exists());
    }

    @Test
    @DisplayName("Should update attendance threshold and generate audit log")
    void shouldUpdateAttendanceThreshold() throws Exception {
        UpdateSettingRequest request = new UpdateSettingRequest("80");

        mockMvc.perform(put("/api/settings/attendance.minimum_percentage")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.settingValue").value("80"));

        // Verify setting was persisted
        SystemSetting updated = systemSettingRepository.findBySettingKey("attendance.minimum_percentage").orElseThrow();
        assertEquals("80", updated.getSettingValue());

        // Verify audit log exists for this action
        List<AuditLog> logs = auditLogRepository.findByEntityNameAndEntityIdOrderByCreatedAtDesc("SystemSetting", "attendance.minimum_percentage");
        assertFalse(logs.isEmpty(), "Audit log should have been created for setting update");
        AuditLog latest = logs.get(0);
        assertEquals("SYSTEM_SETTING_UPDATED", latest.getAction());
        assertEquals("SUCCESS", latest.getStatus());
        assertTrue(latest.getNewValues().contains("80"));
    }

    @Test
    @DisplayName("Should update exam threshold and generate audit log")
    void shouldUpdateExamThreshold() throws Exception {
        UpdateSettingRequest request = new UpdateSettingRequest("75");

        mockMvc.perform(put("/api/settings/exam.minimum_percentage")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.settingValue").value("75"));

        SystemSetting updated = systemSettingRepository.findBySettingKey("exam.minimum_percentage").orElseThrow();
        assertEquals("75", updated.getSettingValue());
    }

    @Test
    @DisplayName("Should reject attendance threshold above 100")
    void shouldRejectAttendanceAbove100() throws Exception {
        UpdateSettingRequest request = new UpdateSettingRequest("150");

        mockMvc.perform(put("/api/settings/attendance.minimum_percentage")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    @DisplayName("Should reject attendance threshold below 0")
    void shouldRejectAttendanceBelow0() throws Exception {
        UpdateSettingRequest request = new UpdateSettingRequest("-10");

        mockMvc.perform(put("/api/settings/attendance.minimum_percentage")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    @DisplayName("Should reject exam threshold above 100")
    void shouldRejectExamAbove100() throws Exception {
        UpdateSettingRequest request = new UpdateSettingRequest("105");

        mockMvc.perform(put("/api/settings/exam.minimum_percentage")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("Should reject exam threshold below 0")
    void shouldRejectExamBelow0() throws Exception {
        UpdateSettingRequest request = new UpdateSettingRequest("-5");

        mockMvc.perform(put("/api/settings/exam.minimum_percentage")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("Should reject unauthenticated access to settings")
    void shouldRejectUnauthenticatedAccess() throws Exception {
        mockMvc.perform(get("/api/settings"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(put("/api/settings/attendance.minimum_percentage")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpdateSettingRequest("80"))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Should query audit logs with pagination, search, and action filters")
    void shouldQueryAuditLogsWithFilters() throws Exception {
        // Trigger a setting update to ensure at least one audit record exists
        mockMvc.perform(put("/api/settings/institute.name")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpdateSettingRequest("RBG Technologies Official"))))
                .andExpect(status().isOk());

        // Test querying audit logs
        mockMvc.perform(get("/api/audit-logs")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("action", "SYSTEM_SETTING_UPDATED")
                        .param("page", "0")
                        .param("size", "25"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.content", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$.data.content[0].action").value("SYSTEM_SETTING_UPDATED"))
                .andExpect(jsonPath("$.data.content[0].status").value("SUCCESS"));

        // Test search filter
        mockMvc.perform(get("/api/audit-logs")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("search", "institute.name"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", hasSize(greaterThanOrEqualTo(1))));

        // Test distinct actions
        mockMvc.perform(get("/api/audit-logs/actions")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasItem("SYSTEM_SETTING_UPDATED")));

        // Test distinct entities
        mockMvc.perform(get("/api/audit-logs/entities")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasItem("SystemSetting")));
    }

    @Test
    @DisplayName("Should fetch single audit log record by ID")
    void shouldGetAuditLogDetailsById() throws Exception {
        // Trigger an audit log
        mockMvc.perform(put("/api/settings/institute.phone")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpdateSettingRequest("+91 99999 88888"))))
                .andExpect(status().isOk());

        List<AuditLog> logs = auditLogRepository.findByEntityNameAndEntityIdOrderByCreatedAtDesc("SystemSetting", "institute.phone");
        assertFalse(logs.isEmpty());
        Long auditId = logs.get(0).getId();

        mockMvc.perform(get("/api/audit-logs/" + auditId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.id").value(auditId))
                .andExpect(jsonPath("$.data.action").value("SYSTEM_SETTING_UPDATED"))
                .andExpect(jsonPath("$.data.entityName").value("SystemSetting"))
                .andExpect(jsonPath("$.data.entityId").value("institute.phone"))
                .andExpect(jsonPath("$.data.newValues", containsString("+91 99999 88888")));
    }

    @Test
    @DisplayName("Should ensure audit logs cannot be modified or deleted via API")
    void shouldNotAllowAuditLogUpdateOrDelete() throws Exception {
        // PUT on /api/audit-logs/1 should return 405 Method Not Allowed, 404, or 403
        mockMvc.perform(put("/api/audit-logs/1")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"action\":\"FAKE\"}"))
                .andExpect(result -> {
                    int status = result.getResponse().getStatus();
                    assertTrue(status == 405 || status == 404 || status == 403, "Must not allow PUT on audit logs");
                });

        // DELETE on /api/audit-logs/1 should return 405, 404, or 403
        mockMvc.perform(delete("/api/audit-logs/1")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(result -> {
                    int status = result.getResponse().getStatus();
                    assertTrue(status == 405 || status == 404 || status == 403, "Must not allow DELETE on audit logs");
                });
    }

    @Test
    @DisplayName("Setting change dynamically affects eligibility without restart")
    void shouldDynamicallyAffectEligibilityWhenThresholdChanges() throws Exception {
        // 1. Create a course and batch
        Course course = new Course();
        course.setCourseName("Dynamic Setting Course");
        course.setDuration("3 Months");
        course.setFee(new BigDecimal("25000.00"));
        course.setActive(true);
        course = courseRepository.save(course);

        int batchNum = 9800 + (int)(Math.random() * 1000);
        Batch batch = new Batch();
        batch.setBatchNumber(batchNum);
        batch.setBatchName("Batch " + batchNum + " Dynamic");
        batch.setCourse(course);
        batch.setStartDate(LocalDate.now().minusMonths(1));
        batch.setTiming("10:00 - 12:00");
        batch.setStatus(BatchStatus.ACTIVE);
        batch = batchRepository.save(batch);

        // 2. Create student with 80% attendance (8 Present, 2 Absent)
        Student student = new Student();
        student.setStudentCode("RBG" + batchNum + "01");
        student.setFullName("Dynamic Student");
        student.setPhone("9876599801");
        student.setEmail("dynamic@rbgtest.com");
        student.setGender(Gender.MALE);
        student.setQualification("B.Tech");
        student.setStream("CSE");
        student.setPassedOutYear(2023);
        student.setBatch(batch);
        student.setStatus(StudentStatus.ACTIVE);
        student.setJobGuarantee(false);
        student = studentRepository.save(student);

        for (int i = 1; i <= 8; i++) {
            Attendance att = new Attendance();
            att.setStudent(student);
            att.setAttendanceDate(LocalDate.now().minusDays(i));
            att.setStatus(AttendanceStatus.PRESENT);
            att.setProgramType(ProgramType.MAIN_COURSE);
            attendanceRepository.save(att);
        }
        for (int i = 9; i <= 10; i++) {
            Attendance att = new Attendance();
            att.setStudent(student);
            att.setAttendanceDate(LocalDate.now().minusDays(i));
            att.setStatus(AttendanceStatus.ABSENT);
            att.setProgramType(ProgramType.MAIN_COURSE);
            attendanceRepository.save(att);
        }

        // At standard threshold of 75%, 80% attendance is ELIGIBLE
        mockMvc.perform(get("/api/eligibility/student/" + student.getId())
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.attendance.eligible").value(true));

        // Now dynamically change attendance threshold to 85%
        mockMvc.perform(put("/api/settings/attendance.minimum_percentage")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpdateSettingRequest("85"))))
                .andExpect(status().isOk());

        // Now check student eligibility again -> should now be NOT_ELIGIBLE (80% < 85%)!
        mockMvc.perform(get("/api/eligibility/student/" + student.getId())
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.attendance.eligible").value(false))
                .andExpect(jsonPath("$.data.attendance.numericRequired").value(85.0))
                .andExpect(jsonPath("$.data.reasons", hasItem(containsString("below the required 85%"))));
    }
}
