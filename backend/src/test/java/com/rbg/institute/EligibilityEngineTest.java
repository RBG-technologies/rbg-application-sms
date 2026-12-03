package com.rbg.institute;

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
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
class EligibilityEngineTest {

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
    private JobGuaranteeEnrollmentRepository jobGuaranteeEnrollmentRepository;

    private String adminToken;
    private Course testCourse;
    private Batch testBatch;
    private Student testStudent;

    @BeforeEach
    void setUp() throws Exception {
        // Obtain Admin JWT token
        LoginRequest loginRequest = new LoginRequest("admin", "Admin@123");
        MvcResult authResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andReturn();

        String responseBody = authResult.getResponse().getContentAsString();
        adminToken = objectMapper.readTree(responseBody).path("data").path("accessToken").asText();

        // Create reference Course and Batch using setters
        testCourse = new Course();
        testCourse.setCourseName("QA Test Automation Engine 911");
        testCourse.setDescription("Automated QA engineering");
        testCourse.setDuration("4 Months");
        testCourse.setFee(new BigDecimal("35000.00"));
        testCourse.setActive(true);
        testCourse = courseRepository.save(testCourse);

        testBatch = new Batch();
        testBatch.setBatchNumber(911);
        testBatch.setBatchName("Batch 911 Eligibility");
        testBatch.setCourse(testCourse);
        testBatch.setStartDate(LocalDate.now().minusMonths(2));
        testBatch.setTiming("09:00 - 11:00");
        testBatch.setStatus(BatchStatus.ACTIVE);
        testBatch = batchRepository.save(testBatch);

        testStudent = new Student();
        testStudent.setStudentCode("RBG911001");
        testStudent.setFullName("Suresh Raina");
        testStudent.setPhone("9876591101");
        testStudent.setEmail("suresh.raina@rbgtest.com");
        testStudent.setGender(Gender.MALE);
        testStudent.setQualification("B.Tech");
        testStudent.setStream("CSE");
        testStudent.setPassedOutYear(2023);
        testStudent.setBatch(testBatch);
        testStudent.setStatus(StudentStatus.ACTIVE);
        testStudent.setJobGuarantee(false);
        testStudent = studentRepository.save(testStudent);
    }

    private void createAttendance(Student s, Batch b, int presentDays, int absentDays) {
        int day = 1;
        for (int i = 0; i < presentDays; i++, day++) {
            Attendance att = new Attendance();
            att.setStudent(s);
            att.setAttendanceDate(LocalDate.now().minusDays(day));
            att.setStatus(AttendanceStatus.PRESENT);
            att.setProgramType(ProgramType.MAIN_COURSE);
            attendanceRepository.save(att);
        }
        for (int i = 0; i < absentDays; i++, day++) {
            Attendance att = new Attendance();
            att.setStudent(s);
            att.setAttendanceDate(LocalDate.now().minusDays(day));
            att.setStatus(AttendanceStatus.ABSENT);
            att.setProgramType(ProgramType.MAIN_COURSE);
            attendanceRepository.save(att);
        }
    }

    private OnlineExam createExam(String name, String code) {
        OnlineExam exam = new OnlineExam();
        exam.setExamName(name);
        exam.setExamType(OnlineExamType.TOPIC_TEST);
        exam.setCourse(testCourse);
        exam.setBatch(testBatch);
        exam.setExamDate(LocalDate.now());
        exam.setDurationMinutes(60);
        exam.setMaxMarks(new BigDecimal("100.00"));
        exam.setPassingMarks(new BigDecimal("70.00"));
        exam.setStatus(OnlineExamStatus.RESULT_PUBLISHED);
        return onlineExamRepository.save(exam);
    }

    private ExamAttempt createAttempt(OnlineExam exam, Student student, BigDecimal score, BigDecimal pct, AttemptResult result) {
        ExamAttempt attempt = new ExamAttempt();
        attempt.setOnlineExam(exam);
        attempt.setStudent(student);
        attempt.setStartedAt(LocalDateTime.now().minusDays(2).minusMinutes(45));
        attempt.setExpiresAt(LocalDateTime.now().minusDays(2).plusMinutes(15));
        attempt.setSubmittedAt(LocalDateTime.now().minusDays(2));
        attempt.setScore(score);
        attempt.setPercentage(pct);
        attempt.setResult(result);
        attempt.setStatus(AttemptStatus.EVALUATED);
        return examAttemptRepository.save(attempt);
    }

    private StudentFee createFee(Student student, BigDecimal finalAmt, BigDecimal paidAmt, BigDecimal balAmt, FeeStatus status) {
        StudentFee fee = new StudentFee();
        fee.setStudent(student);
        fee.setCourse(testCourse);
        fee.setBatch(testBatch);
        fee.setFeeType(FeeType.COURSE_FEE);
        fee.setOriginalAmount(finalAmt);
        fee.setDiscountAmount(BigDecimal.ZERO);
        fee.setFinalAmount(finalAmt);
        fee.setPaidAmount(paidAmt);
        fee.setBalanceAmount(balAmt);
        fee.setStatus(status);
        fee.setDueDate(LocalDate.now().plusMonths(1));
        return studentFeeRepository.save(fee);
    }

    @Test
    @DisplayName("Should return ELIGIBLE when attendance, exam, and fees all pass thresholds")
    void shouldReturnEligibleWhenAllRulesPass() throws Exception {
        // Attendance: 8 Present, 2 Absent = 80.0% (>= 75%)
        createAttendance(testStudent, testBatch, 8, 2);

        // Exam: 1 completed attempt with 85.0% (>= 70%)
        OnlineExam exam = createExam("Core Java Assessment", "EX-JAVA-911");
        createAttempt(exam, testStudent, new BigDecimal("85.00"), new BigDecimal("85.00"), AttemptResult.PASS);

        // Fee: Paid in full (outstanding = 0)
        createFee(testStudent, new BigDecimal("35000.00"), new BigDecimal("35000.00"), BigDecimal.ZERO, FeeStatus.PAID);

        mockMvc.perform(get("/api/eligibility/student/" + testStudent.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .param("context", "GENERAL"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.overallEligible").value(true))
                .andExpect(jsonPath("$.data.overallStatus").value("ELIGIBLE"))
                .andExpect(jsonPath("$.data.attendance.eligible").value(true))
                .andExpect(jsonPath("$.data.attendance.status").value("ELIGIBLE"))
                .andExpect(jsonPath("$.data.attendance.actualValue").value("80.0%"))
                .andExpect(jsonPath("$.data.exam.eligible").value(true))
                .andExpect(jsonPath("$.data.exam.status").value("ELIGIBLE"))
                .andExpect(jsonPath("$.data.exam.actualValue").value("85.0%"))
                .andExpect(jsonPath("$.data.fees.eligible").value(true))
                .andExpect(jsonPath("$.data.fees.status").value("ELIGIBLE"))
                .andExpect(jsonPath("$.data.reasons", hasSize(0)));
    }

    @Test
    @DisplayName("Should return NOT_ELIGIBLE with reason when attendance is below required threshold")
    void shouldReturnNotEligibleWhenAttendanceFails() throws Exception {
        // Attendance: 6 Present, 4 Absent = 60.0% (< 75%)
        createAttendance(testStudent, testBatch, 6, 4);

        // Exam: 80%
        OnlineExam exam = createExam("Selenium Assessment", "EX-SEL-911");
        createAttempt(exam, testStudent, new BigDecimal("80.00"), new BigDecimal("80.00"), AttemptResult.PASS);

        // Fee: Paid
        createFee(testStudent, new BigDecimal("35000.00"), new BigDecimal("35000.00"), BigDecimal.ZERO, FeeStatus.PAID);

        mockMvc.perform(get("/api/eligibility/student/" + testStudent.getId())
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.overallEligible").value(false))
                .andExpect(jsonPath("$.data.overallStatus").value("NOT_ELIGIBLE"))
                .andExpect(jsonPath("$.data.attendance.eligible").value(false))
                .andExpect(jsonPath("$.data.attendance.actualValue").value("60.0%"))
                .andExpect(jsonPath("$.data.reasons", hasItem(containsString("Attendance is 60.0%, below the required 75%"))));
    }

    @Test
    @DisplayName("Should return NOT_ELIGIBLE with reason when exam score is below threshold")
    void shouldReturnNotEligibleWhenExamFails() throws Exception {
        // Attendance: 90%
        createAttendance(testStudent, testBatch, 9, 1);

        // Exam: 62% (< 70%)
        OnlineExam exam = createExam("API Testing", "EX-API-911");
        createAttempt(exam, testStudent, new BigDecimal("62.00"), new BigDecimal("62.00"), AttemptResult.FAIL);

        // Fee: Paid
        createFee(testStudent, new BigDecimal("35000.00"), new BigDecimal("35000.00"), BigDecimal.ZERO, FeeStatus.PAID);

        mockMvc.perform(get("/api/eligibility/student/" + testStudent.getId())
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.overallEligible").value(false))
                .andExpect(jsonPath("$.data.exam.eligible").value(false))
                .andExpect(jsonPath("$.data.reasons", hasItem(containsString("Exam score is 62.0%, below the required 70%"))));
    }

    @Test
    @DisplayName("Should return NOT_ELIGIBLE with reason when fee balance is outstanding")
    void shouldReturnNotEligibleWhenFeesAreOutstanding() throws Exception {
        // Attendance: 100%
        createAttendance(testStudent, testBatch, 5, 0);

        // Exam: 80%
        OnlineExam exam = createExam("SQL Assessment", "EX-SQL-911");
        createAttempt(exam, testStudent, new BigDecimal("80.00"), new BigDecimal("80.00"), AttemptResult.PASS);

        // Fee: ₹15,000 outstanding balance
        createFee(testStudent, new BigDecimal("35000.00"), new BigDecimal("20000.00"), new BigDecimal("15000.00"), FeeStatus.PARTIALLY_PAID);

        mockMvc.perform(get("/api/eligibility/student/" + testStudent.getId())
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.overallEligible").value(false))
                .andExpect(jsonPath("$.data.fees.eligible").value(false))
                .andExpect(jsonPath("$.data.reasons", hasItem(containsString("Outstanding fee balance is ₹15,000"))));
    }

    @Test
    @DisplayName("Should return multiple failure reasons in priority order")
    void shouldReturnNotEligibleWhenMultipleRulesFail() throws Exception {
        // Attendance: 50% (< 75%)
        createAttendance(testStudent, testBatch, 1, 1);

        // Fee: ₹10,000 pending
        createFee(testStudent, new BigDecimal("35000.00"), new BigDecimal("25000.00"), new BigDecimal("10000.00"), FeeStatus.PARTIALLY_PAID);

        mockMvc.perform(get("/api/eligibility/student/" + testStudent.getId())
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.overallEligible").value(false))
                // Must have failure reasons for attendance, exam (no attempts), and fees
                .andExpect(jsonPath("$.data.reasons", hasSize(greaterThanOrEqualTo(2))));
    }

    @Test
    @DisplayName("Should return NOT_EVALUATED and not eligible when exam has not been attempted")
    void shouldReturnNotEligibleWhenExamIsNotEvaluated() throws Exception {
        mockMvc.perform(get("/api/eligibility/student/" + testStudent.getId())
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.exam.status").value("NOT_EVALUATED"))
                .andExpect(jsonPath("$.data.exam.eligible").value(false))
                .andExpect(jsonPath("$.data.reasons", hasItem("No evaluated exam result is available.")));
    }

    @Test
    @DisplayName("Should evaluate Job Guarantee enrollment requirement when context is JOB_GUARANTEE")
    void shouldEvaluateJobGuaranteeEnrollment() throws Exception {
        // Evaluate in JOB_GUARANTEE context without active JG enrollment
        mockMvc.perform(get("/api/eligibility/student/" + testStudent.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .param("context", "JOB_GUARANTEE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.jobGuarantee.eligible").value(false))
                .andExpect(jsonPath("$.data.jobGuarantee.status").value("NOT_ELIGIBLE"))
                .andExpect(jsonPath("$.data.reasons", hasItem("Student is not enrolled in Job Guarantee.")));

        // Now enroll student in Job Guarantee
        JobGuaranteeEnrollment jge = new JobGuaranteeEnrollment();
        jge.setStudent(testStudent);
        jge.setStatus(JobGuaranteeStatus.ACTIVE);
        jge.setEnrollmentDate(LocalDate.now());
        jge.setStartDate(LocalDate.now());
        jobGuaranteeEnrollmentRepository.save(jge);

        mockMvc.perform(get("/api/eligibility/student/" + testStudent.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .param("context", "JOB_GUARANTEE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.jobGuarantee.eligible").value(true))
                .andExpect(jsonPath("$.data.jobGuarantee.status").value("ELIGIBLE"));
    }

    @Test
    @DisplayName("Should not require Job Guarantee enrollment for GENERAL context")
    void shouldNotRequireJobGuaranteeForGeneralContext() throws Exception {
        // Attendance 100%
        createAttendance(testStudent, testBatch, 5, 0);

        // Exam 80%
        OnlineExam exam = createExam("General Test", "EX-GEN-911");
        createAttempt(exam, testStudent, new BigDecimal("80.00"), new BigDecimal("80.00"), AttemptResult.PASS);

        // Fees: Paid
        createFee(testStudent, new BigDecimal("35000.00"), new BigDecimal("35000.00"), BigDecimal.ZERO, FeeStatus.PAID);

        mockMvc.perform(get("/api/eligibility/student/" + testStudent.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .param("context", "GENERAL"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.overallEligible").value(true))
                .andExpect(jsonPath("$.data.overallStatus").value("ELIGIBLE"));
    }

    @Test
    @DisplayName("Should return bulk eligibility evaluation with pagination and summary")
    void shouldEvaluateBulkEligibility() throws Exception {
        mockMvc.perform(get("/api/eligibility")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("batchId", testBatch.getId().toString())
                        .param("context", "GENERAL"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.content", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$.data.summary.totalEvaluated", greaterThanOrEqualTo(1)))
                .andExpect(jsonPath("$.data.summary.requiredAttendancePercentage").value(75.0))
                .andExpect(jsonPath("$.data.summary.requiredExamPercentage").value(70.0));
    }

    @Test
    @DisplayName("Should export eligibility records to Excel (.xlsx) with Apache POI")
    void shouldExportEligibilityToExcelWithApachePoi() throws Exception {
        MvcResult exportResult = mockMvc.perform(get("/api/eligibility/export")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("batchId", testBatch.getId().toString())
                        .param("context", "GENERAL"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .andExpect(header().string("Content-Disposition", containsString("RBG_Eligibility_Report_")))
                .andReturn();

        byte[] bytes = exportResult.getResponse().getContentAsByteArray();
        assertNotNull(bytes);
        assertTrue(bytes.length > 0);

        try (Workbook workbook = new XSSFWorkbook(new ByteArrayInputStream(bytes))) {
            Sheet sheet = workbook.getSheet("Eligibility");
            assertNotNull(sheet, "Eligibility sheet should exist");
            assertTrue(sheet.getLastRowNum() >= 5, "Workbook should contain title, filter banners, header, and data rows");
        }
    }

    @Test
    @DisplayName("Should return 401 when unauthenticated")
    void shouldDenyUnauthenticatedAccess() throws Exception {
        mockMvc.perform(get("/api/eligibility/student/" + testStudent.getId()))
                .andExpect(status().isUnauthorized());
    }
}
