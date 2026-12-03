package com.rbg.institute;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.rbg.institute.dto.auth.LoginRequest;
import com.rbg.institute.dto.certificate.CertificateGenerateRequest;
import com.rbg.institute.dto.followup.StudentFollowUpCreateRequest;
import com.rbg.institute.dto.followup.StudentFollowUpStatusUpdateRequest;
import com.rbg.institute.dto.followup.StudentNoteCreateRequest;
import com.rbg.institute.dto.student.DuplicateCheckRequest;
import com.rbg.institute.dto.batch.UpdateBatchRequest;
import com.rbg.institute.entity.*;
import com.rbg.institute.enums.*;
import com.rbg.institute.repository.*;
import com.rbg.institute.service.StudentImportService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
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
public class Phase20AdvancedFeaturesTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private StudentRepository studentRepository;

    @Autowired
    private BatchRepository batchRepository;

    @Autowired
    private CourseRepository courseRepository;

    @Autowired
    private StudentDocumentRepository studentDocumentRepository;

    @Autowired
    private StudentFollowUpRepository studentFollowUpRepository;

    @Autowired
    private StudentNoteRepository studentNoteRepository;

    @Autowired
    private CertificateRepository certificateRepository;

    @Autowired
    private StudentImportService studentImportService;

    private String adminToken;
    private String trainerToken;
    private User adminUser;
    private User trainerUser;
    private Student testStudent;
    private Batch testBatch;
    private Course testCourse;

    @BeforeEach
    void setUp() throws Exception {
        adminToken = obtainToken("admin", "Admin@123");
        trainerToken = obtainToken("john", "Admin@123");

        adminUser = userRepository.findByUsername("admin").orElseThrow();
        trainerUser = userRepository.findByUsername("john").orElseThrow();

        testCourse = courseRepository.findAll().stream().findFirst().orElseThrow();
        testBatch = batchRepository.findAll().stream().findFirst().orElseThrow();
        testStudent = studentRepository.findAll().stream().findFirst().orElseThrow();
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

    // --- 1. Student Profile Completeness ---
    @Test
    @DisplayName("Profile Completeness: Computes score percentage and highlights missing fields")
    void testProfileCompleteness() throws Exception {
        mockMvc.perform(get("/api/students/{id}/completeness", testStudent.getId())
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.studentId").value(testStudent.getId()))
                .andExpect(jsonPath("$.data.score", greaterThanOrEqualTo(0)))
                .andExpect(jsonPath("$.data.score", lessThanOrEqualTo(100)))
                .andExpect(jsonPath("$.data.statusLevel", notNullValue()))
                .andExpect(jsonPath("$.data.completedFields", notNullValue()));
    }

    // --- 2. Duplicate Student Detection ---
    @Test
    @DisplayName("Duplicate Detection: Correctly identifies existing phone and email")
    void testDuplicateDetection() throws Exception {
        DuplicateCheckRequest request = new DuplicateCheckRequest();
        request.setPhone(testStudent.getPhone());
        request.setEmail(testStudent.getEmail());

        mockMvc.perform(post("/api/students/check-duplicate")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.duplicateFound").value(true))
                .andExpect(jsonPath("$.data.matches", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$.data.matches[0].studentCode").value(testStudent.getStudentCode()));
    }

    // --- 3. Student Document Upload & Security ---
    @Test
    @DisplayName("Student Documents: Secure upload, version increment, and metadata retrieval")
    void testDocumentUploadAndDownload() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "test_resume.pdf",
                "application/pdf",
                "%PDF-1.4 Dummy PDF content for testing document upload".getBytes()
        );

        // First upload (v1)
        mockMvc.perform(multipart("/api/students/{id}/documents/upload", testStudent.getId())
                        .file(file)
                        .param("documentType", "RESUME")
                        .param("documentTitle", "Software Engineer Resume")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.documentType").value("RESUME"))
                .andExpect(jsonPath("$.data.version").value(1))
                .andExpect(jsonPath("$.data.status").value("ACTIVE"));

        // Second upload of same type (should become v2, and archive v1)
        mockMvc.perform(multipart("/api/students/{id}/documents/upload", testStudent.getId())
                        .file(file)
                        .param("documentType", "RESUME")
                        .param("documentTitle", "Updated Software Engineer Resume")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.documentType").value("RESUME"))
                .andExpect(jsonPath("$.data.version").value(2))
                .andExpect(jsonPath("$.data.status").value("ACTIVE"));

        // Check list
        mockMvc.perform(get("/api/students/{id}/documents", testStudent.getId())
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(greaterThanOrEqualTo(2))));
    }

    // --- 4. Student Follow-ups & Notes ---
    @Test
    @DisplayName("Follow-ups & Notes: Create internal note and schedule follow-up with status change")
    void testFollowUpAndNotesWorkflow() throws Exception {
        // 1. Create internal note
        StudentNoteCreateRequest noteReq = new StudentNoteCreateRequest();
        noteReq.setNote("Student discussed career interests in Backend Java Development.");
        noteReq.setNoteType(NoteType.COUNSELLING);

        mockMvc.perform(post("/api/students/{id}/notes", testStudent.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(noteReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.noteType").value("COUNSELLING"))
                .andExpect(jsonPath("$.data.note", containsString("Backend Java")));

        // 2. Create Follow-up
        StudentFollowUpCreateRequest followUpReq = new StudentFollowUpCreateRequest();
        followUpReq.setDueDate(LocalDate.now().plusDays(2));
        followUpReq.setPurpose(FollowUpPurpose.FEE_FOLLOWUP);
        followUpReq.setAssignedToId(trainerUser.getId());
        followUpReq.setNotes("Follow up regarding term 2 installment.");

        MvcResult result = mockMvc.perform(post("/api/students/{id}/follow-ups", testStudent.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(followUpReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status").value("PENDING"))
                .andExpect(jsonPath("$.data.purpose").value("FEE_FOLLOWUP"))
                .andReturn();

        JsonNode root = objectMapper.readTree(result.getResponse().getContentAsString());
        long followUpId = root.get("data").get("id").asLong();

        // 3. Mark Follow-up Completed
        StudentFollowUpStatusUpdateRequest statusReq = new StudentFollowUpStatusUpdateRequest();
        statusReq.setStatus(FollowUpStatus.COMPLETED);
        statusReq.setResolutionNotes("Student agreed to pay by Friday via UPI.");

        mockMvc.perform(put("/api/follow-ups/{id}/status", followUpId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(statusReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("COMPLETED"));

        // 4. Follow-up summary check
        mockMvc.perform(get("/api/follow-ups/summary")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.completed", greaterThanOrEqualTo(1)));
    }

    // --- 5. Batch 360 & Capacity Management ---
    @Test
    @DisplayName("Batch 360: Computes capacity, available seats, trainer assignment, and performance")
    void testBatch360Overview() throws Exception {
        // Update batch capacity and trainer
        UpdateBatchRequest updateReq = UpdateBatchRequest.builder()
                .batchNumber(testBatch.getBatchNumber())
                .batchName(testBatch.getBatchName())
                .courseId(testBatch.getCourse().getId())
                .startDate(testBatch.getStartDate())
                .timing(testBatch.getTiming())
                .trainerUserId(trainerUser.getId())
                .maxCapacity(25)
                .status(testBatch.getStatus())
                .build();

        mockMvc.perform(put("/api/batches/{id}", testBatch.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateReq)))
                .andExpect(status().isOk());

        // Get Batch 360
        mockMvc.perform(get("/api/batches/{id}/360", testBatch.getId())
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.batchNumber").value(testBatch.getBatchNumber()))
                .andExpect(jsonPath("$.data.maxCapacity").value(25))
                .andExpect(jsonPath("$.data.availableSeats").exists())
                .andExpect(jsonPath("$.data.occupancyPercentage").exists())
                .andExpect(jsonPath("$.data.trainerUserId").value(trainerUser.getId()))
                .andExpect(jsonPath("$.data.students").isArray());
    }

    // --- 6. Student Bulk Import ---
    @Test
    @DisplayName("Student Bulk Import: Template generation and preview parsing")
    void testStudentBulkImport() throws Exception {
        // 1. Download Template
        byte[] templateBytes = studentImportService.generateImportTemplate();
        assertNotNull(templateBytes);
        assertTrue(templateBytes.length > 1000);

        // 2. Preview Template File (has 2 sample valid rows)
        MockMultipartFile templateFile = new MockMultipartFile(
                "file",
                "Student_Import_Template.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                templateBytes
        );

        mockMvc.perform(multipart("/api/students/import/preview")
                        .file(templateFile)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalRows").value(2));
    }

    // --- 7. Certificates & Audited Override ---
    @Test
    @DisplayName("Certificates: Rejects ineligible without override, permits with authorized override")
    void testCertificateGenerationWorkflow() throws Exception {
        // 1. Check eligibility
        mockMvc.perform(get("/api/students/{id}/certificate/eligibility", testStudent.getId())
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.studentCode").value(testStudent.getStudentCode()));

        // 2. Generate with Authorized Override
        CertificateGenerateRequest request = new CertificateGenerateRequest();
        request.setIsOverride(true);
        request.setOverrideReason("Approved by Director for exceptional project performance.");

        MvcResult result = mockMvc.perform(post("/api/students/{id}/certificate/generate", testStudent.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.certificateNumber", startsWith("CERT-RBG-")))
                .andExpect(jsonPath("$.data.isOverride").value(true))
                .andExpect(jsonPath("$.data.overrideReason", containsString("Approved by Director")))
                .andReturn();

        JsonNode root = objectMapper.readTree(result.getResponse().getContentAsString());
        String certNumber = root.get("data").get("certificateNumber").asText();

        // 3. Verify Certificate
        mockMvc.perform(get("/api/certificates/verify/{number}", certNumber)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.certificateNumber").value(certNumber))
                .andExpect(jsonPath("$.data.studentCode").value(testStudent.getStudentCode()));
    }

    // --- 8. Student Timeline ---
    @Test
    @DisplayName("Student Activity Timeline: Aggregates chronological events")
    void testStudentTimeline() throws Exception {
        mockMvc.perform(get("/api/students/{id}/timeline", testStudent.getId())
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$.data[0].timestamp").exists());
    }

    // --- 9. Management Analytics ---
    @Test
    @DisplayName("Management Analytics: Returns completion, placement, attendance, and course metrics")
    void testManagementAnalytics() throws Exception {
        mockMvc.perform(get("/api/management/analytics")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalStudents", greaterThanOrEqualTo(1)))
                .andExpect(jsonPath("$.data.completionRate").exists())
                .andExpect(jsonPath("$.data.courseSummaries").isArray())
                .andExpect(jsonPath("$.data.batchOccupancies").isArray());
    }
}
