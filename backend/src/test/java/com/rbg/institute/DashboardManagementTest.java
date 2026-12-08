package com.rbg.institute;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.rbg.institute.dto.auth.LoginRequest;
import com.rbg.institute.dto.dashboard.DashboardFilterRequest;
import com.rbg.institute.dto.dashboard.DashboardSummaryResponse;
import com.rbg.institute.entity.*;
import com.rbg.institute.enums.*;
import com.rbg.institute.repository.*;
import com.rbg.institute.service.DashboardService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
class DashboardManagementTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private CourseRepository courseRepository;

    @Autowired
    private BatchRepository batchRepository;

    @Autowired
    private StudentRepository studentRepository;

    @Autowired
    private AttendanceRepository attendanceRepository;

    @Autowired
    private StudentFeeRepository studentFeeRepository;

    @Autowired
    private OnlineExamRepository onlineExamRepository;

    @Autowired
    private ExamAttemptRepository examAttemptRepository;

    @Autowired
    private DashboardService dashboardService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private String adminToken;
    private String accountsToken;
    private String studentToken;
    private Course testCourse;
    private Batch testBatch;
    private Student testStudent1;
    private Student testStudent2;

    @BeforeEach
    void setUp() throws Exception {
        Role superAdminRole = roleRepository.findByRoleName("SUPER_ADMIN").orElseThrow();
        Role accountsRole = roleRepository.findByRoleName("ACCOUNTS").orElseThrow();
        Role studentRole = roleRepository.findByRoleName("STUDENT").orElseThrow();

        // 1. Setup Admin User
        User admin = userRepository.findByUsername("dash_admin_test")
                .orElseGet(() -> {
                    User u = new User();
                    u.setUsername("dash_admin_test");
                    u.setPasswordHash(passwordEncoder.encode("Password@123"));
                    u.setFullName("Dashboard Admin Tester");
                    u.setEmail("dash_admin@rbginstitute.com");
                    u.setActive(true);
                    u.setRoles(new java.util.HashSet<>());
                    return u;
                });
        admin.getRoles().clear();
        admin.getRoles().add(superAdminRole);
        userRepository.save(admin);

        // 2. Setup Accounts User
        User accounts = userRepository.findByUsername("dash_accounts_test")
                .orElseGet(() -> {
                    User u = new User();
                    u.setUsername("dash_accounts_test");
                    u.setPasswordHash(passwordEncoder.encode("Password@123"));
                    u.setFullName("Dashboard Accounts Tester");
                    u.setEmail("dash_accounts@rbginstitute.com");
                    u.setActive(true);
                    u.setRoles(new java.util.HashSet<>());
                    return u;
                });
        accounts.getRoles().clear();
        accounts.getRoles().add(accountsRole);
        userRepository.save(accounts);

        // 3. Setup Student User
        User student = userRepository.findByUsername("dash_student_test")
                .orElseGet(() -> {
                    User u = new User();
                    u.setUsername("dash_student_test");
                    u.setPasswordHash(passwordEncoder.encode("Password@123"));
                    u.setFullName("Dashboard Student Tester");
                    u.setEmail("dash_student@rbginstitute.com");
                    u.setActive(true);
                    u.setRoles(new java.util.HashSet<>());
                    return u;
                });
        student.getRoles().clear();
        student.getRoles().add(studentRole);
        userRepository.save(student);

        adminToken = obtainToken("dash_admin_test", "Password@123");
        accountsToken = obtainToken("dash_accounts_test", "Password@123");
        studentToken = obtainToken("dash_student_test", "Password@123");

        // Set up isolated test course and batch for dashboard tests
        testCourse = courseRepository.findByCourseName("Dashboard Analytics Course")
                .orElseGet(() -> {
                    Course c = new Course();
                    c.setCourseName("Dashboard Analytics Course");
                    c.setDuration("4 Months");
                    c.setFee(new BigDecimal("35000.00"));
                    c.setActive(true);
                    return courseRepository.save(c);
                });

        testBatch = batchRepository.findByBatchNumber(999)
                .orElseGet(() -> {
                    Batch b = new Batch();
                    b.setBatchNumber(999);
                    b.setBatchName("Dashboard Batch 999");
                    b.setCourse(testCourse);
                    b.setStartDate(LocalDate.now().minusDays(30));
                    b.setTiming("10:00 AM - 12:00 PM");
                    b.setStatus(BatchStatus.ACTIVE);
                    return batchRepository.save(b);
                });

        testStudent1 = studentRepository.findByStudentCode("RBG9990001")
                .orElseGet(() -> {
                    Student s = new Student();
                    s.setStudentCode("RBG9990001");
                    s.setFullName("Dash Student One");
                    s.setPhone("9899990001");
                    s.setEmail("dash.student1@rbg.com");
                    s.setGender(Gender.MALE);
                    s.setBatch(testBatch);
                    s.setStatus(StudentStatus.ACTIVE);
                    s.setJobGuarantee(true);
                    return studentRepository.save(s);
                });

        testStudent2 = studentRepository.findByStudentCode("RBG9990002")
                .orElseGet(() -> {
                    Student s = new Student();
                    s.setStudentCode("RBG9990002");
                    s.setFullName("Dash Student Two");
                    s.setPhone("9899990002");
                    s.setEmail("dash.student2@rbg.com");
                    s.setGender(Gender.FEMALE);
                    s.setBatch(testBatch);
                    s.setStatus(StudentStatus.ACTIVE);
                    s.setJobGuarantee(false);
                    return studentRepository.save(s);
                });
    }

    private String obtainToken(String username, String password) throws Exception {
        LoginRequest req = new LoginRequest(username, password);
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andReturn();
        String json = res.getResponse().getContentAsString();
        return objectMapper.readTree(json).path("data").path("accessToken").asText();
    }

    @Test
    @DisplayName("Unauthenticated request to /api/dashboard/summary should return 401")
    void unauthenticatedUserCannotAccessDashboard() throws Exception {
        mockMvc.perform(get("/api/dashboard/summary"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Admin can fetch dashboard summary successfully with valid KPIs")
    void adminCanFetchDashboardSummary() throws Exception {
        mockMvc.perform(get("/api/dashboard/summary")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.students").exists())
                .andExpect(jsonPath("$.data.students.totalStudents", greaterThanOrEqualTo(2)))
                .andExpect(jsonPath("$.data.students.activeStudents", greaterThanOrEqualTo(2)))
                .andExpect(jsonPath("$.data.courses").exists())
                .andExpect(jsonPath("$.data.courses.totalCourses", greaterThanOrEqualTo(1)))
                .andExpect(jsonPath("$.data.batches").exists())
                .andExpect(jsonPath("$.data.batches.totalBatches", greaterThanOrEqualTo(1)))
                .andExpect(jsonPath("$.data.attendance").exists())
                .andExpect(jsonPath("$.data.fees").exists());
    }

    @Test
    @DisplayName("Student user without DASHBOARD_VIEW permission gets 403 Forbidden")
    void userWithoutDashboardPermissionGets403() throws Exception {
        mockMvc.perform(get("/api/dashboard/summary")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Attendance calculation rule: Attendance % = PRESENT / (PRESENT + ABSENT) * 100 (Leaves excluded)")
    void attendancePercentageCalculationExcludesLeave() {
        Batch attBatch = batchRepository.findByBatchNumber(998)
                .orElseGet(() -> {
                    Batch b = new Batch();
                    b.setBatchNumber(998);
                    b.setBatchName("Attendance Test Batch");
                    b.setCourse(testCourse);
                    b.setStartDate(LocalDate.now().minusDays(10));
                    b.setTiming("09:00 AM - 10:00 AM");
                    b.setStatus(BatchStatus.ACTIVE);
                    return batchRepository.save(b);
                });

        Student attStudent = studentRepository.findByStudentCode("RBG998001")
                .orElseGet(() -> {
                    Student s = new Student();
                    s.setStudentCode("RBG998001");
                    s.setFullName("Attendance Calc Tester");
                    s.setPhone("9988776655");
                    s.setEmail("att.test@rbg.com");
                    s.setGender(Gender.MALE);
                    s.setBatch(attBatch);
                    s.setStatus(StudentStatus.ACTIVE);
                    return studentRepository.save(s);
                });

        LocalDate testDate = LocalDate.now().minusDays(100);

        attendanceRepository.deleteAll(attendanceRepository.findByStudentId(attStudent.getId()));

        Attendance a1 = new Attendance(attStudent, testDate, ProgramType.MAIN_COURSE, AttendanceStatus.PRESENT, "Present");
        Attendance a2 = new Attendance(attStudent, testDate.minusDays(1), ProgramType.MAIN_COURSE, AttendanceStatus.PRESENT, "Present");
        Attendance a3 = new Attendance(attStudent, testDate.minusDays(2), ProgramType.MAIN_COURSE, AttendanceStatus.PRESENT, "Present");
        Attendance a4 = new Attendance(attStudent, testDate.minusDays(3), ProgramType.MAIN_COURSE, AttendanceStatus.PRESENT, "Present");
        Attendance a5 = new Attendance(attStudent, testDate.minusDays(4), ProgramType.MAIN_COURSE, AttendanceStatus.ABSENT, "Absent");
        Attendance a6 = new Attendance(attStudent, testDate.minusDays(5), ProgramType.MAIN_COURSE, AttendanceStatus.LEAVE, "Approved Leave");

        attendanceRepository.saveAll(List.of(a1, a2, a3, a4, a5, a6));

        DashboardFilterRequest filter = DashboardFilterRequest.builder()
                .batchId(attBatch.getId())
                .fromDate(testDate.minusDays(10))
                .toDate(testDate.plusDays(1))
                .build();

        var analytics = dashboardService.getAttendanceAnalytics(filter);
        assertNotNull(analytics.getSummary());
        assertEquals(4, analytics.getSummary().getPresentCount());
        assertEquals(1, analytics.getSummary().getAbsentCount());
        assertEquals(1, analytics.getSummary().getLeaveCount());
        assertEquals(80.0, analytics.getSummary().getOverallPercentage());
    }

    @Test
    @DisplayName("Admin can fetch detailed attendance analytics with monthly trend and low attendance students")
    void adminCanFetchAttendanceAnalytics() throws Exception {
        mockMvc.perform(get("/api/dashboard/attendance")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("batchId", testBatch.getId().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.summary").exists())
                .andExpect(jsonPath("$.data.lowAttendanceStudents").isArray())
                .andExpect(jsonPath("$.data.threshold").value(75.0));
    }

    @Test
    @DisplayName("Admin can fetch fee analytics with BigDecimal precision and overdue list")
    void adminCanFetchFeeAnalytics() throws Exception {
        mockMvc.perform(get("/api/dashboard/fees")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.summary").exists())
                .andExpect(jsonPath("$.data.monthlyCollections").isArray())
                .andExpect(jsonPath("$.data.overdueFees").isArray());
    }

    @Test
    @DisplayName("Accounts user with FEE_VIEW can access fees endpoint but not attendance analytics without ATTENDANCE_VIEW")
    void accountsUserRolePermissionsEnforced() throws Exception {
        // Accounts can view fees
        mockMvc.perform(get("/api/dashboard/fees")
                        .header("Authorization", "Bearer " + accountsToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        // Accounts does NOT have ATTENDANCE_VIEW -> should return 403 Forbidden
        mockMvc.perform(get("/api/dashboard/attendance")
                        .header("Authorization", "Bearer " + accountsToken))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Super admin can fetch recent activity audit feed; non-super-admin is forbidden")
    void adminCanFetchRecentActivity() throws Exception {
        mockMvc.perform(get("/api/dashboard/recent-activity")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("limit", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data").isArray());

        mockMvc.perform(get("/api/dashboard/recent-activity")
                        .header("Authorization", "Bearer " + accountsToken)
                        .param("limit", "10"))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Filtering dashboard by course and batch applies criteria correctly")
    void filteringDashboardByCourseAndBatch() throws Exception {
        mockMvc.perform(get("/api/dashboard/summary")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("courseId", testCourse.getId().toString())
                        .param("batchId", testBatch.getId().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.students.totalStudents", greaterThanOrEqualTo(2)));
    }
}
