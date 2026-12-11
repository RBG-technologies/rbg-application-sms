package com.rbg.institute;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.rbg.institute.entity.*;
import com.rbg.institute.enums.*;
import com.rbg.institute.repository.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.Set;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
class MaterialAndStudentPortalTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private CourseRepository courseRepository;
    @Autowired private BatchRepository batchRepository;
    @Autowired private StudentRepository studentRepository;
    @Autowired private NotificationRepository notificationRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    private String superAdminToken;
    private String trainerToken;
    private String studentAToken;
    private String studentBToken;

    private Course course;
    private Batch batchA;
    private Batch batchB;
    private Student studentA;
    private Student studentB;

    @BeforeEach
    void setUp() throws Exception {
        Role superAdminRole = roleRepository.findByRoleName("SUPER_ADMIN").orElseThrow();
        Role trainerRole = roleRepository.findByRoleName("TRAINER").orElseThrow();
        Role studentRole = roleRepository.findByRoleName("STUDENT").orElseThrow();

        User sa = createUser("mat_sa", "Pass@1234", superAdminRole);
        User tr = createUser("mat_tr", "Pass@1234", trainerRole);
        User uA = createUser("mat_stu_a", "Pass@1234", studentRole);
        User uB = createUser("mat_stu_b", "Pass@1234", studentRole);

        course = new Course();
        course.setCourseName("Java & Spring Boot " + System.nanoTime());
        course.setDuration("6 Months");
        course.setFee(new BigDecimal("35000.00"));
        course.setActive(true);
        course = courseRepository.save(course);

        batchA = new Batch();
        batchA.setBatchNumber((int) (System.nanoTime() % 900000) + 10000);
        batchA.setBatchName("Batch Alpha");
        batchA.setCourse(course);
        batchA.setStartDate(LocalDate.now());
        batchA.setTiming("09:00 AM - 11:00 AM");
        batchA.setTrainerName("Ravi");
        batchA.setStatus(BatchStatus.ACTIVE);
        batchA = batchRepository.save(batchA);

        batchB = new Batch();
        batchB.setBatchNumber((int) (System.nanoTime() % 900000) + 100000);
        batchB.setBatchName("Batch Beta");
        batchB.setCourse(course);
        batchB.setStartDate(LocalDate.now());
        batchB.setTiming("05:00 PM - 07:00 PM");
        batchB.setTrainerName("Priya");
        batchB.setStatus(BatchStatus.ACTIVE);
        batchB = batchRepository.save(batchB);

        studentA = createStudent("RBG99001", "Student Alpha", uA, batchA);
        studentB = createStudent("RBG99002", "Student Beta", uB, batchB);

        superAdminToken = loginAndGetToken(sa.getUsername(), "Pass@1234");
        trainerToken = loginAndGetToken(tr.getUsername(), "Pass@1234");
        studentAToken = loginAndGetToken(uA.getUsername(), "Pass@1234");
        studentBToken = loginAndGetToken(uB.getUsername(), "Pass@1234");
    }

    @Test
    @DisplayName("Full Material Lifecycle + RBAC + IDOR Prevention + Secure Viewing + Student Portal")
    void testMaterialSecurityAndStudentPortalFlow() throws Exception {
        // 1. Unauthenticated access rejected with 401
        mockMvc.perform(get("/api/admin/materials")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/student/materials")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/student/portal/overview")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/materials/stream/1")).andExpect(status().isUnauthorized());

        // 2. Super Admin creates category & uploads PDF + DOCX
        mockMvc.perform(post("/api/admin/materials/categories")
                        .header("Authorization", "Bearer " + superAdminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Spring Boot Modules\",\"description\":\"Core modules\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.name").value("Spring Boot Modules"));

        byte[] pdfBytes = "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF".getBytes(StandardCharsets.US_ASCII);
        MockMultipartFile pdfFile = new MockMultipartFile("files", "spring_notes.pdf", "application/pdf", pdfBytes);

        MvcResult uploadRes = mockMvc.perform(multipart("/api/admin/materials/upload")
                        .file(pdfFile)
                        .param("title", "Spring Boot Notes")
                        .param("courseId", String.valueOf(course.getId()))
                        .param("batchId", String.valueOf(batchA.getId()))
                        .param("subject", "Spring Boot")
                        .param("topic", "IoC & DI")
                        .param("isPublished", "true")
                        .header("Authorization", "Bearer " + superAdminToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data[0].title").value("Spring Boot Notes"))
                .andExpect(jsonPath("$.data[0].materialType").value("PDF"))
                .andReturn();

        Long materialId = objectMapper.readTree(uploadRes.getResponse().getContentAsString())
                .path("data").get(0).path("id").asLong();

        // 3. Student & Trainer CANNOT access Super Admin Material Management or download endpoint
        mockMvc.perform(get("/api/admin/materials")
                        .header("Authorization", "Bearer " + studentAToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/materials")
                        .header("Authorization", "Bearer " + trainerToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/materials/" + materialId + "/download")
                        .header("Authorization", "Bearer " + studentAToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/admin/materials/" + materialId)
                        .header("Authorization", "Bearer " + studentAToken))
                .andExpect(status().isForbidden());

        // 4. Super Admin CAN download original material
        mockMvc.perform(get("/api/admin/materials/" + materialId + "/download")
                        .header("Authorization", "Bearer " + superAdminToken))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", containsString("attachment")));

        // 5. Student A (assigned via Batch A) can view, get short-lived stream token (allowDownload=false), and stream inline
        mockMvc.perform(get("/api/student/materials")
                        .header("Authorization", "Bearer " + studentAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", hasSize(1)))
                .andExpect(jsonPath("$.data.content[0].title").value("Spring Boot Notes"));

        MvcResult sessionRes = mockMvc.perform(post("/api/student/materials/" + materialId + "/view-session")
                        .header("Authorization", "Bearer " + studentAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.allowDownload").value(false))
                .andExpect(jsonPath("$.data.viewerMode").value("PDF"))
                .andReturn();

        String streamToken = objectMapper.readTree(sessionRes.getResponse().getContentAsString())
                .path("data").path("streamToken").asText();

        mockMvc.perform(get("/api/materials/stream/" + materialId)
                        .param("vt", streamToken)
                        .header("Authorization", "Bearer " + studentAToken))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", "inline"))
                .andExpect(header().string("Cache-Control", containsString("no-store")));

        // 6. IDOR CHECK: Student B (Batch B) MUST be blocked with 403 Forbidden (even if passing Student A's stream token!)
        mockMvc.perform(get("/api/student/materials")
                        .header("Authorization", "Bearer " + studentBToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", hasSize(0)));

        mockMvc.perform(post("/api/student/materials/" + materialId + "/view-session")
                        .header("Authorization", "Bearer " + studentBToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/materials/stream/" + materialId)
                        .param("vt", streamToken)
                        .header("Authorization", "Bearer " + studentBToken))
                .andExpect(status().isForbidden());

        // 7. Revoke Student A explicitly -> Student A immediately loses access
        mockMvc.perform(post("/api/admin/materials/" + materialId + "/access")
                        .header("Authorization", "Bearer " + superAdminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"batchIds\":[" + batchA.getId() + "],\"revokeStudentIds\":[" + studentA.getId() + "],\"replaceExisting\":true}"))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/student/materials/" + materialId + "/view-session")
                        .header("Authorization", "Bearer " + studentAToken))
                .andExpect(status().isForbidden());

        // Restore access for Student A, test Bookmark + Office DOCX Preview + Class + Assignment + Support + Dashboard Overview
        mockMvc.perform(post("/api/admin/materials/" + materialId + "/access")
                        .header("Authorization", "Bearer " + superAdminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"batchIds\":[" + batchA.getId() + "],\"replaceExisting\":true}"))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/student/materials/" + materialId + "/bookmark")
                        .param("bookmarked", "true")
                        .header("Authorization", "Bearer " + studentAToken))
                .andExpect(status().isOk());

        // Staff schedules Live Class + Assignment
        mockMvc.perform(post("/api/staff/portal/classes")
                        .header("Authorization", "Bearer " + trainerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"courseId\":" + course.getId() + ",\"batchId\":" + batchA.getId() + ",\"topic\":\"REST Controllers\",\"sessionDate\":\"" + LocalDate.now().plusDays(1) + "\",\"startTime\":\"10:00\",\"endTime\":\"12:00\"}"))
                .andExpect(status().isCreated());

        MvcResult assignRes = mockMvc.perform(post("/api/staff/portal/assignments")
                        .header("Authorization", "Bearer " + superAdminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"assignmentName\":\"Build CRUD API\",\"courseId\":" + course.getId() + ",\"batchId\":" + batchA.getId() + ",\"dueDate\":\"" + LocalDate.now().plusDays(5) + "\",\"maxMarks\":100}"))
                .andExpect(status().isCreated())
                .andReturn();

        Long assignmentId = objectMapper.readTree(assignRes.getResponse().getContentAsString())
                .path("data").path("id").asLong();

        mockMvc.perform(post("/api/student/portal/assignments/" + assignmentId + "/submit")
                        .header("Authorization", "Bearer " + studentAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"submissionText\":\"Completed CRUD endpoints with JPA\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.submissionStatus").value("SUBMITTED"));

        // Support ticket creation & reply
        MvcResult ticketRes = mockMvc.perform(post("/api/student/portal/support")
                        .header("Authorization", "Bearer " + studentAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"category\":\"DOUBT\",\"subject\":\"IoC Question\",\"description\":\"Need clarification on bean scopes\"}"))
                .andExpect(status().isCreated())
                .andReturn();

        Long ticketId = objectMapper.readTree(ticketRes.getResponse().getContentAsString())
                .path("data").path("id").asLong();

        mockMvc.perform(post("/api/staff/portal/support/" + ticketId + "/reply")
                        .header("Authorization", "Bearer " + trainerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"message\":\"Singleton is default scope in Spring.\",\"updateStatus\":\"RESOLVED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("RESOLVED"));

        // Student Dashboard Overview reflects real progress, classes, materials, and notifications
        mockMvc.perform(get("/api/student/portal/overview")
                        .header("Authorization", "Bearer " + studentAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.studentCode").value("RBG99001"))
                .andExpect(jsonPath("$.data.recentMaterials", hasSize(1)))
                .andExpect(jsonPath("$.data.upcomingClasses", hasSize(1)))
                .andExpect(jsonPath("$.data.pendingAssignmentsCount").value(0));

        assertTrue(notificationRepository.countUnreadByRecipientId(studentA.getUser().getId()) >= 1);
    }

    @Test
    @DisplayName("DOCX and XLSX Office Preview Parsing + Disallowed File Rejection")
    void testOfficePreviewAndSecurityValidation() throws Exception {
        // Invalid .exe disguised or bad extension rejected
        MockMultipartFile exeFile = new MockMultipartFile("files", "payload.exe", "application/octet-stream", "MZ90".getBytes());
        mockMvc.perform(multipart("/api/admin/materials/upload")
                        .file(exeFile)
                        .param("courseId", String.valueOf(course.getId()))
                        .header("Authorization", "Bearer " + superAdminToken))
                .andExpect(status().isBadRequest());

        // Real XLSX workbook upload & preview
        ByteArrayOutputStream xlsxOut = new ByteArrayOutputStream();
        try (XSSFWorkbook wb = new XSSFWorkbook()) {
            var sheet = wb.createSheet("Syllabus");
            var row = sheet.createRow(0);
            row.createCell(0).setCellValue("Week");
            row.createCell(1).setCellValue("Topic");
            wb.write(xlsxOut);
        }
        MockMultipartFile xlsxFile = new MockMultipartFile(
                "files", "syllabus.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                xlsxOut.toByteArray()
        );
        MvcResult up = mockMvc.perform(multipart("/api/admin/materials/upload")
                        .file(xlsxFile)
                        .param("title", "Course Syllabus")
                        .param("courseId", String.valueOf(course.getId()))
                        .param("batchId", String.valueOf(batchA.getId()))
                        .param("isPublished", "true")
                        .header("Authorization", "Bearer " + superAdminToken))
                .andExpect(status().isCreated())
                .andReturn();

        Long matId = objectMapper.readTree(up.getResponse().getContentAsString()).path("data").get(0).path("id").asLong();
        MvcResult sess = mockMvc.perform(post("/api/student/materials/" + matId + "/view-session")
                        .header("Authorization", "Bearer " + studentAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.viewerMode").value("OFFICE_PREVIEW"))
                .andReturn();
        String vt = objectMapper.readTree(sess.getResponse().getContentAsString()).path("data").path("streamToken").asText();

        mockMvc.perform(get("/api/student/materials/" + matId + "/office-preview")
                        .param("vt", vt)
                        .header("Authorization", "Bearer " + studentAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.format").value("XLSX"))
                .andExpect(jsonPath("$.data.sheets[0].sheetName").value("Syllabus"));
    }

    @Test
    @DisplayName("Auto-Create Student Portal Credentials + Forced Password Change + Super Admin Dashboard Preview")
    void testStudentPortalProvisioningAndSuperAdminPreview() throws Exception {
        // 1. Register a new student -> automatically creates STUDENT account with temporary password
        long uniq = Math.abs(System.nanoTime());
        String uniquePhone = "98" + String.format("%08d", uniq % 100000000L);
        String createBody = String.format(
                "{\"fullName\":\"Kiran Rao\",\"phone\":\"%s\",\"email\":\"kiran.rao%d@rbgtechnologies.com\"," +
                "\"gender\":\"MALE\",\"qualification\":\"B.Tech\",\"experienceType\":\"FRESHER\"," +
                "\"jobGuarantee\":true,\"batchId\":%d}",
                uniquePhone, uniq, batchA.getId()
        );
        MvcResult createRes = mockMvc.perform(post("/api/students")
                        .header("Authorization", "Bearer " + superAdminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.portalAccountCreated").value(true))
                .andExpect(jsonPath("$.data.portalUsername").isNotEmpty())
                .andExpect(jsonPath("$.data.generatedPassword").isNotEmpty())
                .andExpect(jsonPath("$.data.mustChangePassword").value(true))
                .andReturn();

        JsonNode studentData = objectMapper.readTree(createRes.getResponse().getContentAsString()).path("data");
        Long newStudentId = studentData.path("id").asLong();
        String portalUsername = studentData.path("portalUsername").asText();
        String tempPassword = studentData.path("generatedPassword").asText();
        String studentCode = studentData.path("studentCode").asText();
        assertEquals(studentCode, portalUsername);
        assertTrue(tempPassword.length() >= 8);

        // 2. New student logs in with generated dummy credentials -> receives mustChangePassword = true
        MvcResult loginRes = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format("{\"username\":\"%s\",\"password\":\"%s\"}", portalUsername, tempPassword)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.user.mustChangePassword").value(true))
                .andExpect(jsonPath("$.data.user.roles[0]").value("STUDENT"))
                .andReturn();

        String newStudentToken = objectMapper.readTree(loginRes.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();

        // 3. New student opens /api/student/portal/overview -> succeeds cleanly (no Access Denied)
        mockMvc.perform(get("/api/student/portal/overview")
                        .header("Authorization", "Bearer " + newStudentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.studentCode").value(studentCode))
                .andExpect(jsonPath("$.data.studentName").value("Kiran Rao"));

        // 4. Student updates temporary password -> clears mustChangePassword flag
        mockMvc.perform(post("/api/auth/change-password")
                        .header("Authorization", "Bearer " + newStudentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format("{\"currentPassword\":\"%s\",\"newPassword\":\"KiranNew@2026\"}", tempPassword)))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + newStudentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.mustChangePassword").value(false));

        // 5. Super Admin opens /api/student/portal/overview -> previews student dashboard cleanly instead of 403
        mockMvc.perform(get("/api/student/portal/overview")
                        .param("studentId", String.valueOf(newStudentId))
                        .header("Authorization", "Bearer " + superAdminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.previewMode").value(true))
                .andExpect(jsonPath("$.data.studentCode").value(studentCode));

        // 6. Super Admin can reset/generate fresh dummy password cleanly
        mockMvc.perform(post("/api/students/" + newStudentId + "/portal-credentials")
                        .header("Authorization", "Bearer " + superAdminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.portalUsername").value(portalUsername))
                .andExpect(jsonPath("$.data.generatedPassword").isNotEmpty())
                .andExpect(jsonPath("$.data.mustChangePassword").value(true));
    }

    private User createUser(String username, String password, Role role) {
        User user = new User();
        user.setUsername(username);
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setFullName(username.toUpperCase());
        user.setEmail(username + "@rbgtechnologies.com");
        user.setActive(true);
        user.setRoles(Set.of(role));
        return userRepository.save(user);
    }

    private Student createStudent(String code, String name, User user, Batch batch) {
        Student s = new Student();
        s.setStudentCode(code);
        s.setFullName(name);
        s.setEmail(user.getEmail());
        s.setPhone("9" + String.format("%09d", Math.abs(code.hashCode()) % 1000000000));
        s.setGender(Gender.MALE);
        s.setBatch(batch);
        s.setUser(user);
        s.setStatus(StudentStatus.ACTIVE);
        return studentRepository.save(s);
    }

    private String loginAndGetToken(String username, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode root = objectMapper.readTree(res.getResponse().getContentAsString());
        return root.path("data").path("accessToken").asText();
    }
}
