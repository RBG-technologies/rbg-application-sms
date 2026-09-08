package com.rbg.institute;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.rbg.institute.dto.auth.LoginRequest;
import com.rbg.institute.dto.fee.*;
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
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
class FeesAndPaymentsTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private CourseRepository courseRepository;

    @Autowired
    private BatchRepository batchRepository;

    @Autowired
    private StudentRepository studentRepository;

    @Autowired
    private StudentFeeRepository studentFeeRepository;

    @Autowired
    private FeeInstallmentRepository feeInstallmentRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private ObjectMapper objectMapper;

    private String adminToken;
    private String studentToken;
    private Student testStudent;
    private Course testCourse;
    private Batch testBatch;

    @BeforeEach
    void setUp() throws Exception {
        paymentRepository.deleteAll();
        feeInstallmentRepository.deleteAll();
        studentFeeRepository.deleteAll();

        Role superAdminRole = roleRepository.findByRoleName("SUPER_ADMIN").orElseThrow();
        Role studentRole = roleRepository.findByRoleName("STUDENT").orElseThrow();

        // 1. Setup Admin User
        User admin = userRepository.findByUsername("fee_admin_test")
                .orElseGet(() -> {
                    User u = new User();
                    u.setUsername("fee_admin_test");
                    u.setPasswordHash(passwordEncoder.encode("Password@123"));
                    u.setFullName("Fee Admin Tester");
                    u.setEmail("fee_admin@rbginstitute.com");
                    u.setActive(true);
                    u.setRoles(new HashSet<>());
                    return u;
                });
        admin.getRoles().clear();
        admin.getRoles().add(superAdminRole);
        userRepository.save(admin);

        // 2. Setup Course & Batch
        testCourse = courseRepository.findByCourseName("QA Automation")
                .orElseGet(() -> {
                    Course c = new Course();
                    c.setCourseName("QA Automation");
                    c.setDescription("Quality Assurance Automation Training");
                    c.setDuration("4 Months");
                    c.setFee(BigDecimal.valueOf(60000));
                    c.setActive(true);
                    return courseRepository.save(c);
                });

        testBatch = batchRepository.findByBatchNumber(902)
                .orElseGet(() -> {
                    Batch b = new Batch();
                    b.setBatchNumber(902);
                    b.setBatchName("QA Batch 902");
                    b.setCourse(testCourse);
                    b.setStartDate(LocalDate.now());
                    b.setTiming("10:00 - 12:00");
                    b.setStatus(BatchStatus.ACTIVE);
                    return batchRepository.save(b);
                });

        // 3. Setup Student User & Student entity
        User studentUser = userRepository.findByUsername("student_fee_test")
                .orElseGet(() -> {
                    User u = new User();
                    u.setUsername("student_fee_test");
                    u.setPasswordHash(passwordEncoder.encode("Password@123"));
                    u.setFullName("Student Fee Tester");
                    u.setEmail("student_fee@rbginstitute.com");
                    u.setActive(true);
                    u.setRoles(new HashSet<>());
                    return u;
                });
        studentUser.getRoles().clear();
        studentUser.getRoles().add(studentRole);
        studentUser = userRepository.save(studentUser);

        final User finalStudentUser = studentUser;
        testStudent = studentRepository.findByStudentCode("RBG902001")
                .orElseGet(() -> {
                    Student s = new Student();
                    s.setStudentCode("RBG902001");
                    s.setFullName("Rahul Fee Tester");
                    s.setEmail("student_fee@rbginstitute.com");
                    s.setPhone("9876543201");
                    s.setGender(Gender.MALE);
                    s.setBatch(testBatch);
                    s.setStatus(StudentStatus.ACTIVE);
                    s.setUser(finalStudentUser);
                    return studentRepository.save(s);
                });
        testStudent.setUser(finalStudentUser);
        studentRepository.save(testStudent);

        // Authenticate Admin
        MvcResult adminResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("fee_admin_test", "Password@123"))))
                .andExpect(status().isOk())
                .andReturn();
        adminToken = objectMapper.readTree(adminResult.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();

        // Authenticate Student
        MvcResult studentResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("student_fee_test", "Password@123"))))
                .andExpect(status().isOk())
                .andReturn();
        studentToken = objectMapper.readTree(studentResult.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();
    }

    @Test
    @DisplayName("Complete Phase 8 Flow: Create Fee -> Installments -> Payments -> Auto-Calculations -> Receipts -> Void Payment -> Student 360")
    void testCompleteFeesAndPaymentsLifecycle() throws Exception {
        // Step 1: Create Course Fee with discount and 3 installments
        CreateStudentFeeRequest feeRequest = CreateStudentFeeRequest.builder()
                .studentId(testStudent.getId())
                .feeType(FeeType.COURSE_FEE)
                .courseId(testCourse.getId())
                .batchId(testBatch.getId())
                .description("QA Automation Course Fee")
                .originalAmount(BigDecimal.valueOf(60000.00))
                .discountAmount(BigDecimal.valueOf(5000.00))
                .dueDate(LocalDate.now().plusMonths(3))
                .installments(List.of(
                        CreateInstallmentItemRequest.builder().installmentNumber(1).dueDate(LocalDate.now().plusDays(15)).amount(BigDecimal.valueOf(20000.00)).build(),
                        CreateInstallmentItemRequest.builder().installmentNumber(2).dueDate(LocalDate.now().plusMonths(1)).amount(BigDecimal.valueOf(20000.00)).build(),
                        CreateInstallmentItemRequest.builder().installmentNumber(3).dueDate(LocalDate.now().plusMonths(2)).amount(BigDecimal.valueOf(15000.00)).build()
                ))
                .build();

        MvcResult feeResult = mockMvc.perform(post("/api/fees")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(feeRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.originalAmount", is(60000.0)))
                .andExpect(jsonPath("$.data.discountAmount", is(5000.0)))
                .andExpect(jsonPath("$.data.finalAmount", is(55000.0)))
                .andExpect(jsonPath("$.data.balanceAmount", is(55000.0)))
                .andExpect(jsonPath("$.data.paidAmount", anyOf(is(0), is(0.0))))
                .andExpect(jsonPath("$.data.status", is("PENDING")))
                .andExpect(jsonPath("$.data.installments", hasSize(3)))
                .andReturn();

        long feeId = objectMapper.readTree(feeResult.getResponse().getContentAsString())
                .path("data").path("id").asLong();

        // Step 2: Record Payment 1 (₹20,000 via UPI)
        RecordPaymentRequest pay1 = RecordPaymentRequest.builder()
                .studentFeeId(feeId)
                .amount(BigDecimal.valueOf(20000.00))
                .paymentDate(LocalDate.now())
                .paymentMethod(PaymentMethod.UPI)
                .transactionReference("UPI-TEST-99901")
                .remarks("First installment paid via Google Pay")
                .build();

        MvcResult pay1Result = mockMvc.perform(post("/api/payments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(pay1)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.amount", is(20000.0)))
                .andExpect(jsonPath("$.data.previousBalance", is(55000.0)))
                .andExpect(jsonPath("$.data.remainingBalance", is(35000.0)))
                .andExpect(jsonPath("$.data.receiptNumber", startsWith("RBG-PAY-")))
                .andReturn();

        long payment1Id = objectMapper.readTree(pay1Result.getResponse().getContentAsString())
                .path("data").path("id").asLong();
        String receiptNumber1 = objectMapper.readTree(pay1Result.getResponse().getContentAsString())
                .path("data").path("receiptNumber").asText();

        // Verify fee state after Payment 1
        mockMvc.perform(get("/api/fees/" + feeId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.paidAmount", is(20000.0)))
                .andExpect(jsonPath("$.data.balanceAmount", is(35000.0)))
                .andExpect(jsonPath("$.data.status", is("PARTIALLY_PAID")))
                .andExpect(jsonPath("$.data.installments[0].status", is("PAID")))
                .andExpect(jsonPath("$.data.installments[1].status", is("PENDING")));

        // Step 3: Verify Receipt generation
        mockMvc.perform(get("/api/payments/" + payment1Id + "/receipt")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.receiptNumber", is(receiptNumber1)))
                .andExpect(jsonPath("$.data.studentName", is("Rahul Fee Tester")))
                .andExpect(jsonPath("$.data.amountPaid", is(20000.0)))
                .andExpect(jsonPath("$.data.remainingBalance", is(35000.0)));

        // Step 4: Record Payment 2 (₹20,000 via CASH)
        RecordPaymentRequest pay2 = RecordPaymentRequest.builder()
                .studentFeeId(feeId)
                .amount(BigDecimal.valueOf(20000.00))
                .paymentDate(LocalDate.now())
                .paymentMethod(PaymentMethod.CASH)
                .remarks("Second installment received at front desk")
                .build();

        mockMvc.perform(post("/api/payments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(pay2)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.remainingBalance", is(15000.0)));

        // Step 5: Test Overpayment Protection (Attempting to pay ₹20,000 against remaining ₹15,000)
        RecordPaymentRequest overpay = RecordPaymentRequest.builder()
                .studentFeeId(feeId)
                .amount(BigDecimal.valueOf(20000.00))
                .paymentDate(LocalDate.now())
                .paymentMethod(PaymentMethod.UPI)
                .build();

        mockMvc.perform(post("/api/payments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(overpay)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("cannot exceed outstanding balance")));

        // Step 6: Record Final Payment (₹15,000 via BANK_TRANSFER) -> Status becomes PAID
        RecordPaymentRequest pay3 = RecordPaymentRequest.builder()
                .studentFeeId(feeId)
                .amount(BigDecimal.valueOf(15000.00))
                .paymentDate(LocalDate.now())
                .paymentMethod(PaymentMethod.BANK_TRANSFER)
                .transactionReference("NEFT-HDFC-00123")
                .remarks("Final installment paid in full")
                .build();

        mockMvc.perform(post("/api/payments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(pay3)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.remainingBalance", anyOf(is(0), is(0.0))));

        // Verify fee state is now completely PAID
        mockMvc.perform(get("/api/fees/" + feeId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.paidAmount", is(55000.0)))
                .andExpect(jsonPath("$.data.balanceAmount", anyOf(is(0), is(0.0))))
                .andExpect(jsonPath("$.data.status", is("PAID")))
                .andExpect(jsonPath("$.data.installments[2].status", is("PAID")));

        // Step 7: Test Job Guarantee Fee Separation
        // Enroll student in Job Guarantee and create separate JG Fee (₹10,000)
        testStudent.setJobGuarantee(true);
        studentRepository.save(testStudent);

        CreateStudentFeeRequest jgFeeRequest = CreateStudentFeeRequest.builder()
                .studentId(testStudent.getId())
                .feeType(FeeType.JOB_GUARANTEE_FEE)
                .description("Job Guarantee Program Placement Support Fee")
                .originalAmount(BigDecimal.valueOf(10000.00))
                .discountAmount(BigDecimal.ZERO)
                .dueDate(LocalDate.now().plusMonths(6))
                .build();

        MvcResult jgResult = mockMvc.perform(post("/api/fees")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(jgFeeRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.feeType", is("JOB_GUARANTEE_FEE")))
                .andExpect(jsonPath("$.data.finalAmount", is(10000.0)))
                .andReturn();

        long jgFeeId = objectMapper.readTree(jgResult.getResponse().getContentAsString())
                .path("data").path("id").asLong();

        // Pay ₹5,000 towards JG fee
        RecordPaymentRequest jgPay = RecordPaymentRequest.builder()
                .studentFeeId(jgFeeId)
                .amount(BigDecimal.valueOf(5000.00))
                .paymentDate(LocalDate.now())
                .paymentMethod(PaymentMethod.UPI)
                .remarks("Partial JG payment")
                .build();

        mockMvc.perform(post("/api/payments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(jgPay)))
                .andExpect(status().isCreated());

        // Verify Student Fee Profile shows both fees independently
        mockMvc.perform(get("/api/students/" + testStudent.getId() + "/fees")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalCourseFee", is(55000.0)))
                .andExpect(jsonPath("$.data.totalJobGuaranteeFee", is(10000.0)))
                .andExpect(jsonPath("$.data.totalFees", is(65000.0)))
                .andExpect(jsonPath("$.data.totalPaid", is(60000.0)))
                .andExpect(jsonPath("$.data.totalBalance", is(5000.0)))
                .andExpect(jsonPath("$.data.overallStatus", is("PARTIALLY_PAID")));

        // Step 8: Test Financial Summaries
        mockMvc.perform(get("/api/fees/batch/" + testBatch.getId() + "/summary")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.batchName", is("QA Batch 902")))
                .andExpect(jsonPath("$.data.totalFees", greaterThan(0.0)))
                .andExpect(jsonPath("$.data.totalCollected", greaterThan(0.0)));

        mockMvc.perform(get("/api/fees/dashboard")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalFees", greaterThan(0.0)))
                .andExpect(jsonPath("$.data.totalCollected", greaterThan(0.0)));
    }

    @Test
    @DisplayName("Security & Isolation: Student can view own fees but is blocked from viewing another student's receipts")
    void testStudentSecurityIsolation() throws Exception {
        // Create another student
        Role studentRole = roleRepository.findByRoleName("STUDENT").orElseThrow();
        User otherUser = userRepository.findByUsername("other_student_test")
                .orElseGet(() -> {
                    User u = new User();
                    u.setUsername("other_student_test");
                    u.setPasswordHash(passwordEncoder.encode("Password@123"));
                    u.setFullName("Other Student");
                    u.setEmail("other_student@rbginstitute.com");
                    u.setActive(true);
                    u.setRoles(new HashSet<>());
                    return u;
                });
        otherUser.getRoles().clear();
        otherUser.getRoles().add(studentRole);
        otherUser = userRepository.save(otherUser);

        final User finalOtherUser = otherUser;
        Student otherStudent = studentRepository.findByStudentCode("RBG902999")
                .orElseGet(() -> {
                    Student s = new Student();
                    s.setStudentCode("RBG902999");
                    s.setFullName("Other Student");
                    s.setEmail("other_student@rbginstitute.com");
                    s.setPhone("9876543299");
                    s.setGender(Gender.FEMALE);
                    s.setBatch(testBatch);
                    s.setStatus(StudentStatus.ACTIVE);
                    s.setUser(finalOtherUser);
                    return studentRepository.save(s);
                });
        otherStudent.setUser(finalOtherUser);
        studentRepository.save(otherStudent);

        // Admin creates fee and payment for otherStudent
        CreateStudentFeeRequest feeReq = CreateStudentFeeRequest.builder()
                .studentId(otherStudent.getId())
                .feeType(FeeType.COURSE_FEE)
                .courseId(testCourse.getId())
                .description("Other student course fee")
                .originalAmount(BigDecimal.valueOf(40000.00))
                .discountAmount(BigDecimal.ZERO)
                .dueDate(LocalDate.now().plusMonths(1))
                .build();

        MvcResult feeRes = mockMvc.perform(post("/api/fees")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(feeReq)))
                .andExpect(status().isCreated())
                .andReturn();

        long otherFeeId = objectMapper.readTree(feeRes.getResponse().getContentAsString())
                .path("data").path("id").asLong();

        RecordPaymentRequest payReq = RecordPaymentRequest.builder()
                .studentFeeId(otherFeeId)
                .amount(BigDecimal.valueOf(10000.00))
                .paymentDate(LocalDate.now())
                .paymentMethod(PaymentMethod.UPI)
                .build();

        MvcResult payRes = mockMvc.perform(post("/api/payments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(payReq)))
                .andExpect(status().isCreated())
                .andReturn();

        String otherReceiptNo = objectMapper.readTree(payRes.getResponse().getContentAsString())
                .path("data").path("receiptNumber").asText();

        // Student (logged in as testStudent) attempts to access otherStudent's receipt -> Must return 403 Forbidden!
        mockMvc.perform(get("/api/student/fees/my-receipts/" + otherReceiptNo)
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Payment Void: Reversing a payment recalculates balances, status, and records audit trail")
    void testPaymentVoidAndReversal() throws Exception {
        // Create fee for testStudent
        CreateStudentFeeRequest feeRequest = CreateStudentFeeRequest.builder()
                .studentId(testStudent.getId())
                .feeType(FeeType.OTHER_FEE)
                .description("Certification Exam Fee")
                .originalAmount(BigDecimal.valueOf(5000.00))
                .discountAmount(BigDecimal.ZERO)
                .dueDate(LocalDate.now().plusMonths(1))
                .build();

        MvcResult feeRes = mockMvc.perform(post("/api/fees")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(feeRequest)))
                .andExpect(status().isCreated())
                .andReturn();

        long feeId = objectMapper.readTree(feeRes.getResponse().getContentAsString())
                .path("data").path("id").asLong();

        // Pay full amount ₹5,000 -> Status becomes PAID
        RecordPaymentRequest pay = RecordPaymentRequest.builder()
                .studentFeeId(feeId)
                .amount(BigDecimal.valueOf(5000.00))
                .paymentDate(LocalDate.now())
                .paymentMethod(PaymentMethod.CASH)
                .remarks("Full certification payment")
                .build();

        MvcResult payRes = mockMvc.perform(post("/api/payments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(pay)))
                .andExpect(status().isCreated())
                .andReturn();

        long paymentId = objectMapper.readTree(payRes.getResponse().getContentAsString())
                .path("data").path("id").asLong();

        // Verify fee is PAID
        mockMvc.perform(get("/api/fees/" + feeId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("PAID")))
                .andExpect(jsonPath("$.data.balanceAmount", anyOf(is(0), is(0.0))));

        // Void the payment
        VoidPaymentRequest voidReq = VoidPaymentRequest.builder()
                .reason("Erroneous cash entry reversed by manager")
                .build();

        mockMvc.perform(post("/api/payments/" + paymentId + "/void")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(voidReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("VOIDED")))
                .andExpect(jsonPath("$.data.voidReason", containsString("Erroneous cash entry")));

        // Verify fee balance is restored to ₹5,000 and status is PENDING
        mockMvc.perform(get("/api/fees/" + feeId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("PENDING")))
                .andExpect(jsonPath("$.data.paidAmount", anyOf(is(0), is(0.0))))
                .andExpect(jsonPath("$.data.balanceAmount", is(5000.0)));
    }
}
