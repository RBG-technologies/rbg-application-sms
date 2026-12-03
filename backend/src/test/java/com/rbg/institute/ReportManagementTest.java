package com.rbg.institute;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.rbg.institute.dto.auth.LoginRequest;
import com.rbg.institute.entity.*;
import com.rbg.institute.enums.*;
import com.rbg.institute.repository.*;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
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
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayInputStream;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
class ReportManagementTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private CourseRepository courseRepository;

    @Autowired
    private BatchRepository batchRepository;

    @Autowired
    private StudentRepository studentRepository;

    @Autowired
    private AttendanceRepository attendanceRepository;

    @Autowired
    private OnlineExamRepository onlineExamRepository;

    @Autowired
    private ExamAttemptRepository examAttemptRepository;

    @Autowired
    private StudentFeeRepository studentFeeRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private JobGuaranteeEnrollmentRepository jobGuaranteeEnrollmentRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private String adminToken;
    private String trainerToken;
    private String accountsToken;
    private String studentToken;

    private Course testCourse;
    private Batch testBatch;
    private Student testStudent;

    @BeforeEach
    void setUp() throws Exception {
        Role adminRole = roleRepository.findByRoleName("ADMIN").orElseThrow();
        Role trainerRole = roleRepository.findByRoleName("TRAINER").orElseThrow();
        Role accountsRole = roleRepository.findByRoleName("ACCOUNTS").orElseThrow();
        Role studentRole = roleRepository.findByRoleName("STUDENT").orElseThrow();

        // 1. Setup Admin user (has REPORT_VIEW and REPORT_EXPORT)
        User admin = userRepository.findByUsername("rep_admin_test")
                .orElseGet(() -> {
                    User u = new User();
                    u.setUsername("rep_admin_test");
                    u.setPasswordHash(passwordEncoder.encode("Password@123"));
                    u.setFullName("Report Admin Tester");
                    u.setEmail("rep.admin@rbg.com");
                    u.setActive(true);
                    u.setRoles(new HashSet<>(List.of(adminRole)));
                    return userRepository.save(u);
                });

        // 2. Setup Trainer user (has REPORT_VIEW, but NOT REPORT_EXPORT, and NO FEE_VIEW)
        User trainer = userRepository.findByUsername("rep_trainer_test")
                .orElseGet(() -> {
                    User u = new User();
                    u.setUsername("rep_trainer_test");
                    u.setPasswordHash(passwordEncoder.encode("Password@123"));
                    u.setFullName("Report Trainer Tester");
                    u.setEmail("rep.trainer@rbg.com");
                    u.setActive(true);
                    u.setRoles(new HashSet<>(List.of(trainerRole)));
                    return userRepository.save(u);
                });

        // 3. Setup Accounts user (has REPORT_VIEW, REPORT_EXPORT, and FEE_VIEW)
        User accounts = userRepository.findByUsername("rep_accounts_test")
                .orElseGet(() -> {
                    User u = new User();
                    u.setUsername("rep_accounts_test");
                    u.setPasswordHash(passwordEncoder.encode("Password@123"));
                    u.setFullName("Report Accounts Tester");
                    u.setEmail("rep.accounts@rbg.com");
                    u.setActive(true);
                    u.setRoles(new HashSet<>(List.of(accountsRole)));
                    return userRepository.save(u);
                });

        // 4. Setup Student user (no report permissions)
        User studentUser = userRepository.findByUsername("rep_student_test")
                .orElseGet(() -> {
                    User u = new User();
                    u.setUsername("rep_student_test");
                    u.setPasswordHash(passwordEncoder.encode("Password@123"));
                    u.setFullName("Report Student Tester");
                    u.setEmail("rep.student@rbg.com");
                    u.setActive(true);
                    u.setRoles(new HashSet<>(List.of(studentRole)));
                    return userRepository.save(u);
                });

        adminToken = obtainToken("rep_admin_test", "Password@123");
        trainerToken = obtainToken("rep_trainer_test", "Password@123");
        accountsToken = obtainToken("rep_accounts_test", "Password@123");
        studentToken = obtainToken("rep_student_test", "Password@123");

        // Isolated test course and batch 988
        testCourse = courseRepository.findByCourseName("Reports Test Course")
                .orElseGet(() -> {
                    Course c = new Course();
                    c.setCourseName("Reports Test Course");
                    c.setDuration("5 Months");
                    c.setFee(new BigDecimal("45000.00"));
                    c.setActive(true);
                    return courseRepository.save(c);
                });

        testBatch = batchRepository.findByBatchNumber(988)
                .orElseGet(() -> {
                    Batch b = new Batch();
                    b.setBatchNumber(988);
                    b.setBatchName("Reports Batch 988");
                    b.setCourse(testCourse);
                    b.setStartDate(LocalDate.now().minusDays(60));
                    b.setTiming("02:00 PM - 04:00 PM");
                    b.setStatus(BatchStatus.ACTIVE);
                    return batchRepository.save(b);
                });

        // Clean up test student if phone existed
        studentRepository.findByPhone("9888800001").ifPresent(studentRepository::delete);

        testStudent = studentRepository.findByStudentCode("RBG9880001")
                .orElseGet(() -> {
                    Student s = new Student();
                    s.setStudentCode("RBG9880001");
                    s.setFullName("Reports Test Student");
                    s.setPhone("9888800001");
                    s.setEmail("rep.student1@rbg.com");
                    s.setGender(Gender.MALE);
                    s.setQualification("B.Tech");
                    s.setStream("Computer Science");
                    s.setPassedOutYear(2025);
                    s.setBatch(testBatch);
                    s.setStatus(StudentStatus.ACTIVE);
                    s.setJobGuarantee(true);
                    return studentRepository.save(s);
                });

        // Setup test attendance
        LocalDate today = LocalDate.now();
        if (!attendanceRepository.existsByStudentIdAndAttendanceDate(testStudent.getId(), today)) {
            Attendance att = new Attendance();
            att.setStudent(testStudent);
            att.setAttendanceDate(today);
            att.setStatus(AttendanceStatus.PRESENT);
            att.setProgramType(ProgramType.MAIN_COURSE);
            attendanceRepository.save(att);
        }

        // Setup test fee
        Optional<StudentFee> existingFee = studentFeeRepository.findByStudentIdAndFeeType(testStudent.getId(), FeeType.COURSE_FEE);
        if (existingFee.isEmpty()) {
            StudentFee fee = new StudentFee();
            fee.setStudent(testStudent);
            fee.setCourse(testCourse);
            fee.setBatch(testBatch);
            fee.setFeeType(FeeType.COURSE_FEE);
            fee.setOriginalAmount(new BigDecimal("45000.00"));
            fee.setDiscountAmount(new BigDecimal("5000.00"));
            fee.setFinalAmount(new BigDecimal("40000.00"));
            fee.setPaidAmount(new BigDecimal("20000.00"));
            fee.setBalanceAmount(new BigDecimal("20000.00"));
            fee.setDueDate(LocalDate.now().minusDays(5)); // overdue
            fee.setStatus(FeeStatus.PARTIALLY_PAID);
            studentFeeRepository.save(fee);

            // Setup test payment
            Payment p = new Payment();
            p.setStudentFee(fee);
            p.setStudent(testStudent);
            p.setAmount(new BigDecimal("20000.00"));
            p.setPaymentDate(today);
            p.setPaymentMethod(PaymentMethod.UPI);
            p.setStatus(PaymentStatus.SUCCESS);
            p.setReceiptNumber("RBG-REP-000001");
            p.setTransactionReference("UPI-REP-12345");
            paymentRepository.save(p);
        }
    }

    private String obtainToken(String username, String password) throws Exception {
        LoginRequest req = new LoginRequest(username, password);
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();
    }

    // 1. Security Tests
    @Test
    @DisplayName("Unauthenticated request to reports should return 401")
    void unauthenticatedUserCannotAccessReports() throws Exception {
        mockMvc.perform(get("/api/reports/STUDENT_MASTER"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("User without REPORT_VIEW should return 403")
    void userWithoutReportViewCannotAccessReports() throws Exception {
        mockMvc.perform(get("/api/reports/STUDENT_MASTER")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("User with REPORT_VIEW but without REPORT_EXPORT can view report but cannot export to Excel")
    void userWithoutExportPermissionCannotExportExcel() throws Exception {
        // Trainer has REPORT_VIEW -> View succeeds
        mockMvc.perform(get("/api/reports/STUDENT_MASTER")
                        .header("Authorization", "Bearer " + trainerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        // Trainer does NOT have REPORT_EXPORT -> Export returns 403 Forbidden
        mockMvc.perform(get("/api/reports/STUDENT_MASTER/export")
                        .header("Authorization", "Bearer " + trainerToken))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("User without FEE_VIEW cannot access financial reports")
    void userWithoutFeeViewCannotAccessFinancialReports() throws Exception {
        // Trainer does not have FEE_VIEW -> AccessDeniedException mapped to 403
        mockMvc.perform(get("/api/reports/FEE_SUMMARY")
                        .header("Authorization", "Bearer " + trainerToken))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Authorized Accounts user can access Fee and Payment reports")
    void accountsUserCanAccessFinancialReports() throws Exception {
        mockMvc.perform(get("/api/reports/FEE_SUMMARY")
                        .header("Authorization", "Bearer " + accountsToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.content", notNullValue()));

        mockMvc.perform(get("/api/reports/PAYMENT_COLLECTION")
                        .header("Authorization", "Bearer " + accountsToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }

    // 2. Student Reports
    @Test
    @DisplayName("Admin can fetch Student Master Report with search filter")
    void testStudentMasterReport() throws Exception {
        mockMvc.perform(get("/api/reports/STUDENT_MASTER")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("search", "RBG9880001"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.reportType").value("STUDENT_MASTER"))
                .andExpect(jsonPath("$.data.content[0].studentCode").value("RBG9880001"))
                .andExpect(jsonPath("$.data.content[0].studentName").value("Reports Test Student"))
                .andExpect(jsonPath("$.data.content[0].courseName").value("Reports Test Course"))
                .andExpect(jsonPath("$.data.content[0].batchNumber").value(988))
                .andExpect(jsonPath("$.data.summary.totalRecords", greaterThanOrEqualTo(1)));
    }

    @Test
    @DisplayName("Admin can fetch Job Guarantee Student Report")
    void testJobGuaranteeStudentReport() throws Exception {
        mockMvc.perform(get("/api/reports/JOB_GUARANTEE_STUDENT")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("search", "RBG9880001"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.content[0].studentCode").value("RBG9880001"))
                .andExpect(jsonPath("$.data.content[0].mainCourseName").value("Reports Test Course"));
    }

    // 3. Attendance Reports
    @Test
    @DisplayName("Admin can fetch Daily Attendance Report")
    void testDailyAttendanceReport() throws Exception {
        mockMvc.perform(get("/api/reports/DAILY_ATTENDANCE")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("attendanceDate", LocalDate.now().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.reportType").value("DAILY_ATTENDANCE"))
                .andExpect(jsonPath("$.data.summary.primaryMetricLabel").value("Present Today"));
    }

    @Test
    @DisplayName("Admin can fetch Monthly Attendance Report with percentage calculation")
    void testMonthlyAttendanceReport() throws Exception {
        String currentMonth = YearMonth.now().toString();
        mockMvc.perform(get("/api/reports/MONTHLY_ATTENDANCE")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("monthYear", currentMonth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.reportType").value("MONTHLY_ATTENDANCE"))
                .andExpect(jsonPath("$.data.summary.primaryMetricLabel").value("Average Attendance"));
    }

    // 4. Financial Reports
    @Test
    @DisplayName("Admin can fetch Overdue Fees Report with calculated days overdue")
    void testOverdueFeesReport() throws Exception {
        mockMvc.perform(get("/api/reports/OVERDUE_FEES")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("search", "RBG9880001"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.content[0].studentCode").value("RBG9880001"))
                .andExpect(jsonPath("$.data.content[0].daysOverdue", greaterThanOrEqualTo(1)))
                .andExpect(jsonPath("$.data.summary.primaryMetricLabel").value("Total Overdue Balance"));
    }

    // 5. Course & Batch Summaries
    @Test
    @DisplayName("Admin can fetch Course and Batch Summary Reports")
    void testCourseAndBatchSummaryReports() throws Exception {
        mockMvc.perform(get("/api/reports/BATCH_SUMMARY")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("batchId", testBatch.getId().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.content[0].batchNumber").value(988))
                .andExpect(jsonPath("$.data.content[0].activeStudents", greaterThanOrEqualTo(1)));

        mockMvc.perform(get("/api/reports/COURSE_SUMMARY")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("courseId", testCourse.getId().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.content[0].courseName").value("Reports Test Course"));
    }

    // 6. Apache POI Excel Export Validation
    @Test
    @DisplayName("Admin can export Student Master Report to Excel and verify valid POI workbook")
    void testExcelExportGeneratesValidWorkbook() throws Exception {
        MvcResult res = mockMvc.perform(get("/api/reports/STUDENT_MASTER/export")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("search", "RBG9880001"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .andExpect(header().string("Content-Disposition", containsString("attachment; filename=\"RBG-student-master-")))
                .andReturn();

        byte[] bytes = res.getResponse().getContentAsByteArray();
        assertNotNull(bytes);
        assertTrue(bytes.length > 0, "Excel output byte array must not be empty");

        // Inspect workbook with Apache POI
        try (Workbook workbook = new XSSFWorkbook(new ByteArrayInputStream(bytes))) {
            assertNotNull(workbook);
            assertEquals(1, workbook.getNumberOfSheets());
            Sheet sheet = workbook.getSheetAt(0);
            assertNotNull(sheet);

            // Row 0: RBG Technologies
            Row row0 = sheet.getRow(0);
            assertNotNull(row0);
            assertEquals("RBG Technologies", row0.getCell(0).getStringCellValue());

            // Row 1: Student Master Report
            Row row1 = sheet.getRow(1);
            assertEquals("Student Master Report", row1.getCell(0).getStringCellValue());

            // Row 5: Table Header row
            Row headerRow = sheet.getRow(5);
            assertNotNull(headerRow);
            assertEquals("Student ID", headerRow.getCell(0).getStringCellValue());
            assertEquals("Student Name", headerRow.getCell(1).getStringCellValue());
            assertEquals("Phone", headerRow.getCell(2).getStringCellValue());

            // Row 6: First Data row
            Row dataRow = sheet.getRow(6);
            assertNotNull(dataRow, "Export must contain data rows for matching records");
            assertEquals("RBG9880001", dataRow.getCell(0).getStringCellValue());
        }
    }

    @Test
    @DisplayName("Date range validation: fromDate > toDate should return 400 Bad Request")
    void testInvalidDateRangeReturnsBadRequest() throws Exception {
        mockMvc.perform(get("/api/reports/PAYMENT_COLLECTION")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("fromDate", "2026-10-01")
                        .param("toDate", "2026-09-01"))
                .andExpect(status().isBadRequest());
    }
}
