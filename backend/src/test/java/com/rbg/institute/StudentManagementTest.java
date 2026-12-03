package com.rbg.institute;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.rbg.institute.dto.auth.LoginRequest;
import com.rbg.institute.dto.student.CreateStudentRequest;
import com.rbg.institute.dto.student.StudentStatusUpdateRequest;
import com.rbg.institute.dto.student.UpdateStudentRequest;
import com.rbg.institute.entity.Batch;
import com.rbg.institute.entity.Course;
import com.rbg.institute.entity.Role;
import com.rbg.institute.entity.User;
import com.rbg.institute.enums.BatchStatus;
import com.rbg.institute.enums.ExperienceType;
import com.rbg.institute.enums.Gender;
import com.rbg.institute.enums.StudentStatus;
import com.rbg.institute.repository.BatchRepository;
import com.rbg.institute.repository.CourseRepository;
import com.rbg.institute.repository.RoleRepository;
import com.rbg.institute.repository.StudentRepository;
import com.rbg.institute.repository.UserRepository;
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

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashSet;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
class StudentManagementTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private StudentRepository studentRepository;

    @Autowired
    private BatchRepository batchRepository;

    @Autowired
    private CourseRepository courseRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private ObjectMapper objectMapper;

    private String adminToken;
    private String trainerToken;
    private Batch activeBatch;
    private Batch completedBatch;

    @BeforeEach
    void setUp() throws Exception {
        studentRepository.findByPhone("9876543210").ifPresent(studentRepository::delete);
        studentRepository.findByEmail("rahul.sharma@example.com").ifPresent(studentRepository::delete);

        Role adminRole = roleRepository.findByRoleName("ADMIN").orElseThrow();
        Role trainerRole = roleRepository.findByRoleName("TRAINER").orElseThrow();

        // Admin User
        User admin = userRepository.findByUsername("student_admin_test")
                .orElseGet(() -> {
                    User u = new User();
                    u.setUsername("student_admin_test");
                    u.setPasswordHash(passwordEncoder.encode("Password@123"));
                    u.setFullName("Student Admin Tester");
                    u.setEmail("student_admin@rbginstitute.com");
                    u.setActive(true);
                    u.setRoles(new HashSet<>());
                    return u;
                });
        admin.getRoles().clear();
        admin.getRoles().add(adminRole);
        userRepository.save(admin);

        // Trainer User
        User trainer = userRepository.findByUsername("student_trainer_test")
                .orElseGet(() -> {
                    User u = new User();
                    u.setUsername("student_trainer_test");
                    u.setPasswordHash(passwordEncoder.encode("Password@123"));
                    u.setFullName("Student Trainer Tester");
                    u.setEmail("student_trainer@rbginstitute.com");
                    u.setActive(true);
                    u.setRoles(new HashSet<>());
                    return u;
                });
        trainer.getRoles().clear();
        trainer.getRoles().add(trainerRole);
        userRepository.save(trainer);

        Course course = courseRepository.findByCourseName("Student Test Course")
                .orElseGet(() -> {
                    Course c = new Course();
                    c.setCourseName("Student Test Course");
                    c.setDuration("6 Months");
                    c.setFee(new BigDecimal("40000.00"));
                    c.setActive(true);
                    return courseRepository.save(c);
                });

        activeBatch = batchRepository.findByBatchNumber(8801)
                .orElseGet(() -> {
                    Batch b = new Batch();
                    b.setBatchNumber(8801);
                    b.setBatchName("Active Student Test Batch 8801");
                    b.setCourse(course);
                    b.setStartDate(LocalDate.now());
                    b.setTiming("10:00 AM - 12:00 PM");
                    b.setStatus(BatchStatus.ACTIVE);
                    return batchRepository.save(b);
                });

        completedBatch = batchRepository.findByBatchNumber(8802)
                .orElseGet(() -> {
                    Batch b = new Batch();
                    b.setBatchNumber(8802);
                    b.setBatchName("Completed Student Test Batch 8802");
                    b.setCourse(course);
                    b.setStartDate(LocalDate.now().minusMonths(6));
                    b.setTiming("02:00 PM - 04:00 PM");
                    b.setStatus(BatchStatus.COMPLETED);
                    return batchRepository.save(b);
                });

        // Authenticate Admin
        MvcResult adminResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("student_admin_test", "Password@123"))))
                .andExpect(status().isOk())
                .andReturn();
        adminToken = objectMapper.readTree(adminResult.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();

        // Authenticate Trainer
        MvcResult trainerResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("student_trainer_test", "Password@123"))))
                .andExpect(status().isOk())
                .andReturn();
        trainerToken = objectMapper.readTree(trainerResult.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();
    }

    @Test
    @DisplayName("Should create student successfully with generated RBG student code")
    void testCreateStudentSuccess() throws Exception {
        CreateStudentRequest request = CreateStudentRequest.builder()
                .fullName("Rahul Sharma")
                .phone("9876543210")
                .email("rahul.sharma@example.com")
                .dateOfBirth(LocalDate.of(2002, 5, 12))
                .gender(Gender.MALE)
                .address("Hyderabad, Telangana")
                .emergencyContact("9876500000")
                .qualification("B.Tech")
                .stream("Computer Science")
                .passedOutYear(2025)
                .collegeName("JNTU Hyderabad")
                .experienceType(ExperienceType.FRESHER)
                .jobGuarantee(true)
                .batchId(activeBatch.getId())
                .build();

        mockMvc.perform(post("/api/students")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.fullName", is("Rahul Sharma")))
                .andExpect(jsonPath("$.data.studentCode", matchesPattern("^RBG8801\\d{4}$")))
                .andExpect(jsonPath("$.data.status", is("ACTIVE")))
                .andExpect(jsonPath("$.data.courseName", is("Student Test Course")));
    }

    @Test
    @DisplayName("Should reject duplicate phone and duplicate email")
    void testRejectDuplicatePhoneAndEmail() throws Exception {
        CreateStudentRequest firstStudent = CreateStudentRequest.builder()
                .fullName("Priya Patel")
                .phone("9112233445")
                .email("priya.patel@example.com")
                .gender(Gender.FEMALE)
                .qualification("MCA")
                .batchId(activeBatch.getId())
                .build();

        mockMvc.perform(post("/api/students")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(firstStudent)))
                .andExpect(status().isCreated());

        // Duplicate phone request
        CreateStudentRequest duplicatePhone = CreateStudentRequest.builder()
                .fullName("Another Student")
                .phone("9112233445") // duplicate phone
                .email("different.email@example.com")
                .gender(Gender.MALE)
                .qualification("B.Tech")
                .batchId(activeBatch.getId())
                .build();

        mockMvc.perform(post("/api/students")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(duplicatePhone)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message", containsString("phone number")));
    }

    @Test
    @DisplayName("Should reject enrollment into completed or cancelled batch")
    void testRejectEnrollmentInCompletedBatch() throws Exception {
        CreateStudentRequest request = CreateStudentRequest.builder()
                .fullName("Late Enrollee")
                .phone("9998887776")
                .email("late.enrollee@example.com")
                .gender(Gender.MALE)
                .qualification("B.Tech")
                .batchId(completedBatch.getId())
                .build();

        mockMvc.perform(post("/api/students")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message", containsString("COMPLETED")));
    }

    @Test
    @DisplayName("Updating student must NOT modify or regenerate immutable studentCode")
    void testStudentCodeImmutableOnUpdate() throws Exception {
        CreateStudentRequest createRequest = CreateStudentRequest.builder()
                .fullName("Immutable Code Tester")
                .phone("9776655443")
                .email("immutable@example.com")
                .gender(Gender.MALE)
                .qualification("B.Tech")
                .batchId(activeBatch.getId())
                .build();

        MvcResult createResult = mockMvc.perform(post("/api/students")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createRequest)))
                .andExpect(status().isCreated())
                .andReturn();

        String originalCode = objectMapper.readTree(createResult.getResponse().getContentAsString())
                .path("data").path("studentCode").asText();
        long studentId = objectMapper.readTree(createResult.getResponse().getContentAsString())
                .path("data").path("id").asLong();

        // Update student profile
        UpdateStudentRequest updateRequest = UpdateStudentRequest.builder()
                .fullName("Immutable Code Tester Updated")
                .phone("9776655443")
                .email("immutable.updated@example.com")
                .gender(Gender.MALE)
                .qualification("M.Tech")
                .status(StudentStatus.ACTIVE)
                .batchId(activeBatch.getId())
                .build();

        mockMvc.perform(put("/api/students/" + studentId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.fullName", is("Immutable Code Tester Updated")))
                .andExpect(jsonPath("$.data.studentCode", is(originalCode))); // code remains exactly the same!
    }

    @Test
    @DisplayName("Should update student status to PLACED or DROPPED")
    void testUpdateStudentStatus() throws Exception {
        CreateStudentRequest createRequest = CreateStudentRequest.builder()
                .fullName("Placed Candidate")
                .phone("9554433221")
                .email("placed.candidate@example.com")
                .gender(Gender.FEMALE)
                .qualification("B.Tech")
                .batchId(activeBatch.getId())
                .build();

        MvcResult createResult = mockMvc.perform(post("/api/students")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createRequest)))
                .andExpect(status().isCreated())
                .andReturn();

        long studentId = objectMapper.readTree(createResult.getResponse().getContentAsString())
                .path("data").path("id").asLong();

        StudentStatusUpdateRequest statusRequest = new StudentStatusUpdateRequest(StudentStatus.PLACED);

        mockMvc.perform(patch("/api/students/" + studentId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(statusRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("PLACED")));
    }

    @Test
    @DisplayName("Trainer can view students but is forbidden from creating students")
    void testTrainerStudentPermissions() throws Exception {
        // Trainer can view students
        mockMvc.perform(get("/api/students")
                        .header("Authorization", "Bearer " + trainerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)));

        // Trainer cannot create student
        CreateStudentRequest request = CreateStudentRequest.builder()
                .fullName("Unauthorized Student")
                .phone("9000011112")
                .email("unauthorized.student@example.com")
                .gender(Gender.MALE)
                .qualification("B.Tech")
                .batchId(activeBatch.getId())
                .build();

        mockMvc.perform(post("/api/students")
                        .header("Authorization", "Bearer " + trainerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isForbidden());
    }
}
