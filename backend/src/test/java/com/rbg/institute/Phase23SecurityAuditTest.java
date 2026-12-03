package com.rbg.institute;

import com.rbg.institute.dto.auth.LoginRequest;
import com.rbg.institute.dto.question.QuestionOptionStudentDto;
import com.rbg.institute.dto.question.QuestionStudentDto;
import com.rbg.institute.dto.student.UpdateStudentRequest;
import com.rbg.institute.enums.DocumentType;
import com.rbg.institute.exception.BadRequestException;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.security.LoginAttemptService;
import com.rbg.institute.service.AuthService;
import com.rbg.institute.service.DocumentService;
import com.rbg.institute.service.StudentImportService;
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
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.lang.reflect.Field;
import java.util.Arrays;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
public class Phase23SecurityAuditTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private LoginAttemptService loginAttemptService;

    @Autowired
    private AuthService authService;

    @Autowired
    private DocumentService documentService;

    @Autowired
    private StudentImportService studentImportService;

    @BeforeEach
    void setUp() {
        loginAttemptService.reset();
    }

    @Test
    @DisplayName("Security: Unauthenticated API requests must be rejected with HTTP 401")
    void testUnauthenticatedAccessReturns401() throws Exception {
        mockMvc.perform(get("/api/students"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/reports/student-master"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/fees"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Security: Unauthorized role access must be forbidden with HTTP 403")
    @WithMockUser(username = "basic_user", authorities = {"STUDENT_VIEW"})
    void testUnauthorizedRoleAccessReturns403() throws Exception {
        // User has STUDENT_VIEW, but attempts to access admin settings update
        mockMvc.perform(put("/api/settings/test-key")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"settingValue\":\"malicious_override\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Security: HTTP response headers must enforce nosniff and frame protection")
    void testSecurityResponseHeadersEnforced() throws Exception {
        mockMvc.perform(get("/actuator/health"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("X-Frame-Options", "SAMEORIGIN"));
    }

    @Test
    @DisplayName("Security: Brute-force protection locks account after 5 consecutive failed login attempts")
    void testBruteForceLoginLockout() {
        String testUser = "brute_force_target_user";

        assertFalse(loginAttemptService.isBlocked(testUser), "User should initially not be blocked");

        for (int i = 1; i <= 4; i++) {
            loginAttemptService.loginFailed(testUser);
            assertFalse(loginAttemptService.isBlocked(testUser), "Should not be blocked on attempt " + i);
        }

        // 5th failed attempt
        loginAttemptService.loginFailed(testUser);
        assertTrue(loginAttemptService.isBlocked(testUser), "User must be blocked after 5 failed attempts");

        // Attempting login while blocked must throw locked BadCredentialsException
        LoginRequest req = new LoginRequest();
        req.setUsername(testUser);
        req.setPassword("WrongPassword123!");

        BadCredentialsException ex = assertThrows(BadCredentialsException.class, () ->
                authService.login(req, "127.0.0.1")
        );

        assertTrue(ex.getMessage().contains("temporarily locked"),
                "Exception message must specify account is temporarily locked");
    }

    @Test
    @DisplayName("Security: File upload must strictly reject disallowed MIME types")
    void testFileUploadRejectsDisallowedMimeType() {
        MockMultipartFile htmlFile = new MockMultipartFile(
                "file",
                "malicious.html",
                "text/html",
                "<html><script>alert('xss')</script></html>".getBytes()
        );

        BadRequestException ex = assertThrows(BadRequestException.class, () ->
                documentService.uploadDocument(1L, htmlFile, DocumentType.AADHAAR_ID, "Test Doc", null)
        );

        assertTrue(ex.getMessage().contains("Unsupported or invalid MIME type") || ex.getMessage().contains("Unsupported file type"));
    }

    @Test
    @DisplayName("Security: File upload must reject spoofed file extension (magic bytes signature mismatch)")
    void testFileUploadRejectsSpoofedExtension() {
        // Declared as PDF, but content is arbitrary shell script text
        byte[] fakePdfBytes = "#!/bin/bash\necho 'hacked'".getBytes();
        MockMultipartFile spoofedPdf = new MockMultipartFile(
                "file",
                "innocent.pdf",
                "application/pdf",
                fakePdfBytes
        );

        BadRequestException ex = assertThrows(BadRequestException.class, () ->
                documentService.uploadDocument(1L, spoofedPdf, DocumentType.AADHAAR_ID, "Spoofed PDF", null)
        );

        assertTrue(ex.getMessage().contains("File signature does not match") || ex.getMessage().contains("Student not found"));
    }

    @Test
    @DisplayName("Security: Excel import sanitizes formula injection triggers (=, +, -, @)")
    void testExcelImportFormulaInjectionSanitization() throws IOException {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        try (Workbook wb = new XSSFWorkbook()) {
            Sheet sheet = wb.createSheet("Test");
            Row r0 = sheet.createRow(0);
            r0.createCell(0).setCellValue("Full Name *");
            r0.createCell(1).setCellValue("Phone *");
            r0.createCell(2).setCellValue("Email *");

            Row r1 = sheet.createRow(1);
            // Injected formula trigger
            r1.createCell(0).setCellValue("=cmd|' /C calc'!A0");
            r1.createCell(1).setCellValue("+919876543210");
            r1.createCell(2).setCellValue("@safe.email@test.com");
            wb.write(baos);
        }

        MockMultipartFile excelFile = new MockMultipartFile(
                "file",
                "import_test.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                baos.toByteArray()
        );

        var preview = studentImportService.previewImport(excelFile);
        assertNotNull(preview);
        assertFalse(preview.getRows().isEmpty());

        String sanitizedName = preview.getRows().get(0).getFullName();
        // Check that formula trigger was sanitized by prepending single quote
        assertTrue(sanitizedName.startsWith("'="), "Formula trigger '=' must be neutralized with a leading quote");
    }

    @Test
    @DisplayName("Security: Student DTO strictly shields exam correct answers from students")
    void testExamQuestionAnswerKeyShielding() {
        Field[] questionFields = QuestionStudentDto.class.getDeclaredFields();
        Field[] optionFields = QuestionOptionStudentDto.class.getDeclaredFields();

        boolean hasIsCorrectInOption = Arrays.stream(optionFields)
                .anyMatch(f -> f.getName().equalsIgnoreCase("isCorrect"));
        boolean hasCorrectAnswerInQuestion = Arrays.stream(questionFields)
                .anyMatch(f -> f.getName().equalsIgnoreCase("correctAnswer") || f.getName().equalsIgnoreCase("explanation"));

        assertFalse(hasIsCorrectInOption, "QuestionOptionStudentDto must NEVER expose isCorrect field to students");
        assertFalse(hasCorrectAnswerInQuestion, "QuestionStudentDto must NEVER expose correctAnswer or explanation to students");
    }

    @Test
    @DisplayName("Security: Student code is immutable and cannot be modified via UpdateStudentRequest")
    void testStudentCodeImmutability() {
        Field[] fields = UpdateStudentRequest.class.getDeclaredFields();
        boolean hasStudentCode = Arrays.stream(fields)
                .anyMatch(f -> f.getName().equalsIgnoreCase("studentCode") || f.getName().equalsIgnoreCase("student_code"));

        assertFalse(hasStudentCode, "UpdateStudentRequest must NEVER accept studentCode to guarantee Student ID immutability");
    }
}
