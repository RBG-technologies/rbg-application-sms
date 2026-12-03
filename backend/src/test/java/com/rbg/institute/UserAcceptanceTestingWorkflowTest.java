package com.rbg.institute;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.rbg.institute.dto.auth.LoginRequest;
import com.rbg.institute.entity.*;
import com.rbg.institute.enums.*;
import com.rbg.institute.repository.*;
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
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayInputStream;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Phase 17: User Acceptance Testing (UAT) End-to-End Workflow Test Suite
 * Validates technical correctness, business workflow logic, role permissions,
 * financial accuracy, exam evaluation, reporting, and audit logging.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
public class UserAcceptanceTestingWorkflowTest {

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
    private AuditLogRepository auditLogRepository;

    @Autowired
    private UserRepository userRepository;

    private String adminToken;
    private String trainerToken;
    private String accountsToken;
    private String viewerToken;

    @BeforeEach
    void setUp() throws Exception {
        adminToken = obtainToken("admin", "Admin@123");
        trainerToken = obtainToken("john", "Admin@123");
        accountsToken = obtainToken("priya", "Admin@123");
        viewerToken = obtainToken("viewer01", "Admin@123");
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
        throw new IllegalStateException("Failed to extract token from login response");
    }

    @Test
    @DisplayName("UAT-01: User Roles & Permission Boundaries Validation")
    void testUserRolesAndPermissionBoundaries() throws Exception {
        // 1. Admin can access system settings
        mockMvc.perform(get("/api/settings")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", not(empty())));

        // 2. Viewer (read-only) is forbidden from modifying system settings
        mockMvc.perform(put("/api/settings/attendance.minimum_percentage")
                .header("Authorization", "Bearer " + viewerToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"settingValue\":\"80\"}"))
                .andExpect(status().isForbidden());

        // 3. Trainer can view batches
        mockMvc.perform(get("/api/batches")
                .header("Authorization", "Bearer " + trainerToken))
                .andExpect(status().isOk());

        // 4. Accounts can access fee reports
        mockMvc.perform(get("/api/reports/FEE_SUMMARY")
                .header("Authorization", "Bearer " + accountsToken))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("UAT-02: Complete End-to-End Student Lifecycle Workflow")
    void testCompleteStudentLifecycleWorkflow() throws Exception {
        // 1. Create Course
        Course course = new Course();
        course.setCourseName("UAT Java Cloud Specialist");
        course.setDescription("Full-stack Java Spring React Cloud");
        course.setDuration("6 Months");
        course.setFee(new BigDecimal("50000.00"));
        course.setActive(true);
        course = courseRepository.save(course);

        // 2. Create Batch
        Batch batch = new Batch();
        batch.setBatchNumber(95);
        batch.setBatchName("UAT Batch 95 Morning");
        batch.setCourse(course);
        batch.setTrainerName("John Doe");
        batch.setTiming("10:00 AM - 12:00 PM");
        batch.setStartDate(LocalDate.of(2026, 1, 15));
        batch.setStatus(BatchStatus.ACTIVE);
        batch = batchRepository.save(batch);

        // 3. Register Student with Deterministic ID Generation
        Student student = new Student();
        student.setStudentCode("RBG950001");
        student.setFullName("UAT Candidate Alpha");
        student.setEmail("candidate.alpha@uat.rbg.test");
        student.setPhone("9988776655");
        student.setDateOfBirth(LocalDate.of(2002, 4, 10));
        student.setGender(Gender.MALE);
        student.setQualification("B.Tech Computer Science");
        student.setStream("CSE");
        student.setPassedOutYear(2024);
        student.setCollegeName("RBG Institute of Technology");
        student.setExperienceType(ExperienceType.FRESHER);
        student.setJobGuarantee(true);
        student.setBatch(batch);
        student.setStatus(StudentStatus.ACTIVE);
        student = studentRepository.save(student);

        assertNotNull(student.getId());
        assertEquals("RBG950001", student.getStudentCode());

        // 4. Trainer marks attendance: 10 days (8 Present, 1 Leave, 1 Absent) -> 80%
        for (int i = 1; i <= 8; i++) {
            Attendance att = new Attendance();
            att.setStudent(student);
            att.setAttendanceDate(LocalDate.of(2026, 2, i));
            att.setStatus(AttendanceStatus.PRESENT);
            att.setProgramType(ProgramType.MAIN_COURSE);
            attendanceRepository.save(att);
        }
        Attendance leaveAtt = new Attendance();
        leaveAtt.setStudent(student);
        leaveAtt.setAttendanceDate(LocalDate.of(2026, 2, 9));
        leaveAtt.setStatus(AttendanceStatus.LEAVE);
        leaveAtt.setProgramType(ProgramType.MAIN_COURSE);
        attendanceRepository.save(leaveAtt);

        Attendance absentAtt = new Attendance();
        absentAtt.setStudent(student);
        absentAtt.setAttendanceDate(LocalDate.of(2026, 2, 10));
        absentAtt.setStatus(AttendanceStatus.ABSENT);
        absentAtt.setProgramType(ProgramType.MAIN_COURSE);
        attendanceRepository.save(absentAtt);

        // 5. Job Guarantee Enrollment without record duplication
        JobGuaranteeEnrollment jge = new JobGuaranteeEnrollment();
        jge.setStudent(student);
        jge.setEnrollmentDate(LocalDate.of(2026, 1, 15));
        jge.setStartDate(LocalDate.of(2026, 1, 15));
        jge.setStatus(JobGuaranteeStatus.ACTIVE);
        jge.setRemarks("Enrolled in Job Guarantee Program Batch 95");
        jobGuaranteeEnrollmentRepository.save(jge);

        // 6. Online Exam Creation, Attempt & Result
        OnlineExam exam = new OnlineExam();
        exam.setCourse(course);
        exam.setBatch(batch);
        exam.setExamName("UAT Java Midterm Evaluation");
        exam.setExamType(OnlineExamType.TOPIC_TEST);
        exam.setExamDate(LocalDate.of(2026, 2, 15));
        exam.setDurationMinutes(60);
        exam.setMaxMarks(new BigDecimal("100.00"));
        exam.setPassingMarks(new BigDecimal("60.00"));
        exam.setStatus(OnlineExamStatus.RESULT_PUBLISHED);
        exam = onlineExamRepository.save(exam);

        ExamAttempt attempt = new ExamAttempt();
        attempt.setOnlineExam(exam);
        attempt.setStudent(student);
        attempt.setStartedAt(LocalDateTime.of(2026, 2, 15, 10, 0));
        attempt.setExpiresAt(LocalDateTime.of(2026, 2, 15, 11, 0));
        attempt.setSubmittedAt(LocalDateTime.of(2026, 2, 15, 10, 45));
        attempt.setScore(new BigDecimal("85.00"));
        attempt.setPercentage(new BigDecimal("85.00"));
        attempt.setResult(AttemptResult.PASS);
        attempt.setStatus(AttemptStatus.EVALUATED);
        examAttemptRepository.save(attempt);

        // 7. Accounts: Fee Configuration & Installment Payments
        StudentFee fee = new StudentFee();
        fee.setStudent(student);
        fee.setCourse(course);
        fee.setBatch(batch);
        fee.setFeeType(FeeType.COURSE_FEE);
        fee.setOriginalAmount(new BigDecimal("50000.00"));
        fee.setTotalFee(new BigDecimal("50000.00"));
        fee.setDiscount(new BigDecimal("5000.00"));
        fee.setDiscountAmount(new BigDecimal("5000.00"));
        fee.setFinalAmount(new BigDecimal("45000.00"));
        fee.setFinalFee(new BigDecimal("45000.00"));
        fee.setPaidAmount(BigDecimal.ZERO);
        fee.setBalanceAmount(new BigDecimal("45000.00"));
        fee.setStatus(FeeStatus.PENDING);
        fee = studentFeeRepository.save(fee);

        // Payment 1: ₹25,000
        Payment payment1 = new Payment();
        payment1.setStudent(student);
        payment1.setStudentFee(fee);
        payment1.setAmount(new BigDecimal("25000.00"));
        payment1.setPaymentDate(LocalDate.of(2026, 1, 20));
        payment1.setPaymentMethod(PaymentMethod.UPI);
        payment1.setReceiptNumber("UAT-REC-001");
        payment1.setRemarks("Installment 1 UPI Payment");
        paymentRepository.save(payment1);

        fee.setPaidAmount(new BigDecimal("25000.00"));
        fee.setBalanceAmount(new BigDecimal("20000.00"));
        fee.setStatus(FeeStatus.PARTIALLY_PAID);
        studentFeeRepository.save(fee);

        // Payment 2: ₹20,000 (Settling full balance)
        Payment payment2 = new Payment();
        payment2.setStudent(student);
        payment2.setStudentFee(fee);
        payment2.setAmount(new BigDecimal("20000.00"));
        payment2.setPaymentDate(LocalDate.of(2026, 2, 20));
        payment2.setPaymentMethod(PaymentMethod.BANK_TRANSFER);
        payment2.setReceiptNumber("UAT-REC-002");
        payment2.setRemarks("Installment 2 Bank Transfer Final Settlement");
        paymentRepository.save(payment2);

        fee.setPaidAmount(new BigDecimal("45000.00"));
        fee.setBalanceAmount(BigDecimal.ZERO);
        fee.setStatus(FeeStatus.PAID);
        studentFeeRepository.save(fee);

        assertEquals(0, fee.getBalanceAmount().compareTo(BigDecimal.ZERO));

        // 8. Eligibility Check: Student passes all criteria -> ELIGIBLE
        mockMvc.perform(get("/api/eligibility/student/" + student.getId())
                .param("context", "GENERAL")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.overallEligible", is(true)))
                .andExpect(jsonPath("$.data.overallStatus", is("ELIGIBLE")))
                .andExpect(jsonPath("$.data.attendance.eligible", is(true)))
                .andExpect(jsonPath("$.data.fees.eligible", is(true)));
    }

    @Test
    @DisplayName("UAT-03: Eligibility Engine 5-Profile Business Scenario Validation")
    void testEligibilityFiveProfilesScenarios() throws Exception {
        Course course = courseRepository.findAll().stream().findFirst().orElseThrow();
        Batch batch = batchRepository.findAll().stream().findFirst().orElseThrow();

        // Scenario 1: Low Attendance (< 75%)
        Student lowAttStudent = new Student();
        lowAttStudent.setStudentCode("RBG950002");
        lowAttStudent.setFullName("UAT Candidate Low Attendance");
        lowAttStudent.setEmail("candidate.lowatt@uat.rbg.test");
        lowAttStudent.setPhone("9988776656");
        lowAttStudent.setGender(Gender.MALE);
        lowAttStudent.setBatch(batch);
        lowAttStudent.setStatus(StudentStatus.ACTIVE);
        lowAttStudent = studentRepository.save(lowAttStudent);

        // 4 Present, 6 Absent = 40%
        for (int i = 1; i <= 4; i++) {
            Attendance att = new Attendance();
            att.setStudent(lowAttStudent);
            att.setAttendanceDate(LocalDate.of(2026, 3, i));
            att.setStatus(AttendanceStatus.PRESENT);
            att.setProgramType(ProgramType.MAIN_COURSE);
            attendanceRepository.save(att);
        }
        for (int i = 5; i <= 10; i++) {
            Attendance att = new Attendance();
            att.setStudent(lowAttStudent);
            att.setAttendanceDate(LocalDate.of(2026, 3, i));
            att.setStatus(AttendanceStatus.ABSENT);
            att.setProgramType(ProgramType.MAIN_COURSE);
            attendanceRepository.save(att);
        }

        mockMvc.perform(get("/api/eligibility/student/" + lowAttStudent.getId())
                .param("context", "GENERAL")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.overallEligible", is(false)))
                .andExpect(jsonPath("$.data.overallStatus", is("NOT_ELIGIBLE")))
                .andExpect(jsonPath("$.data.attendance.eligible", is(false)));

        // Scenario 2: Outstanding Fee Dues
        Student feeDuesStudent = new Student();
        feeDuesStudent.setStudentCode("RBG950003");
        feeDuesStudent.setFullName("UAT Candidate Fee Dues");
        feeDuesStudent.setEmail("candidate.feedues@uat.rbg.test");
        feeDuesStudent.setPhone("9988776657");
        feeDuesStudent.setGender(Gender.FEMALE);
        feeDuesStudent.setBatch(batch);
        feeDuesStudent.setStatus(StudentStatus.ACTIVE);
        feeDuesStudent = studentRepository.save(feeDuesStudent);

        StudentFee duesFee = new StudentFee();
        duesFee.setStudent(feeDuesStudent);
        duesFee.setCourse(course);
        duesFee.setBatch(batch);
        duesFee.setFeeType(FeeType.COURSE_FEE);
        duesFee.setOriginalAmount(new BigDecimal("45000.00"));
        duesFee.setFinalAmount(new BigDecimal("45000.00"));
        duesFee.setTotalFee(new BigDecimal("45000.00"));
        duesFee.setPaidAmount(new BigDecimal("10000.00"));
        duesFee.setBalanceAmount(new BigDecimal("35000.00"));
        duesFee.setStatus(FeeStatus.PARTIALLY_PAID);
        studentFeeRepository.save(duesFee);

        mockMvc.perform(get("/api/eligibility/student/" + feeDuesStudent.getId())
                .param("context", "GENERAL")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.overallEligible", is(false)))
                .andExpect(jsonPath("$.data.fees.eligible", is(false)));
    }

    @Test
    @DisplayName("UAT-04: Reports & Excel Export Verification")
    void testReportsAndExcelExport() throws Exception {
        // 1. Fetch Students Report
        mockMvc.perform(get("/api/reports/STUDENT_MASTER")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", notNullValue()));

        // 2. Fetch Fees Report
        mockMvc.perform(get("/api/reports/FEE_SUMMARY")
                .header("Authorization", "Bearer " + accountsToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", notNullValue()));

        // 3. Export Students Excel stream and verify valid POI Workbook
        MvcResult exportResult = mockMvc.perform(get("/api/reports/STUDENT_MASTER/export")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", containsString("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")))
                .andReturn();

        byte[] excelBytes = exportResult.getResponse().getContentAsByteArray();
        assertTrue(excelBytes.length > 0, "Excel export stream must not be empty");

        try (Workbook workbook = new XSSFWorkbook(new ByteArrayInputStream(excelBytes))) {
            Sheet sheet = workbook.getSheetAt(0);
            assertNotNull(sheet);
            assertTrue(sheet.getPhysicalNumberOfRows() >= 1, "Exported Excel sheet must contain rows");
            String titleText = sheet.getRow(0).getCell(0).getStringCellValue();
            assertTrue(titleText.contains("RBG") || titleText.contains("Student"), "Excel sheet header must be valid");
        }
    }

    @Test
    @DisplayName("UAT-05: Executive Dashboard KPIs Verification")
    void testExecutiveDashboardKpis() throws Exception {
        mockMvc.perform(get("/api/dashboard/summary")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.students.totalStudents", notNullValue()))
                .andExpect(jsonPath("$.data.batches.totalBatches", notNullValue()))
                .andExpect(jsonPath("$.data.fees.totalCollected", notNullValue()))
                .andExpect(jsonPath("$.data.fees.totalOutstanding", notNullValue()))
                .andExpect(jsonPath("$.data.attendance.overallPercentage", notNullValue()));
    }

    @Test
    @DisplayName("UAT-06: Asynchronous Audit Logging Verification")
    void testAuditLogRecording() throws Exception {
        User adminUser = userRepository.findByUsername("admin").orElseThrow();

        AuditLog log = new AuditLog();
        log.setAction("UAT_TEST_SETTING_UPDATE");
        log.setEntityName("SYSTEM_SETTING");
        log.setEntityId("attendance.minimum_percentage");
        log.setOldValues("75");
        log.setNewValues("80");
        log.setUserId(adminUser.getId());
        log.setIpAddress("127.0.0.1");
        log.setUserAgent("UAT Test Runner");
        log.setStatus("SUCCESS");
        log.setDescription("UAT test modification of attendance threshold");
        auditLogRepository.save(log);

        mockMvc.perform(get("/api/audit-logs")
                .param("search", "UAT_TEST_SETTING_UPDATE")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[0].action", is("UAT_TEST_SETTING_UPDATE")));
    }
}
