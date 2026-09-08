package com.rbg.institute;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.rbg.institute.dto.auth.LoginRequest;
import com.rbg.institute.dto.batch.BatchStatusUpdateRequest;
import com.rbg.institute.dto.batch.CreateBatchRequest;
import com.rbg.institute.dto.batch.UpdateBatchRequest;
import com.rbg.institute.entity.Batch;
import com.rbg.institute.entity.Course;
import com.rbg.institute.entity.Role;
import com.rbg.institute.entity.User;
import com.rbg.institute.enums.BatchStatus;
import com.rbg.institute.repository.BatchRepository;
import com.rbg.institute.repository.CourseRepository;
import com.rbg.institute.repository.RoleRepository;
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
class BatchManagementTest {

    @Autowired
    private MockMvc mockMvc;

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
    private Course activeCourse;
    private Course inactiveCourse;

    @BeforeEach
    void setUp() throws Exception {
        Role adminRole = roleRepository.findByRoleName("ADMIN").orElseThrow();
        Role trainerRole = roleRepository.findByRoleName("TRAINER").orElseThrow();

        // Admin User
        User admin = userRepository.findByUsername("batch_admin_test")
                .orElseGet(() -> {
                    User u = new User();
                    u.setUsername("batch_admin_test");
                    u.setPasswordHash(passwordEncoder.encode("Password@123"));
                    u.setFullName("Batch Admin Tester");
                    u.setEmail("batch_admin@rbginstitute.com");
                    u.setActive(true);
                    u.setRoles(new HashSet<>());
                    return u;
                });
        admin.getRoles().clear();
        admin.getRoles().add(adminRole);
        userRepository.save(admin);

        // Trainer User
        User trainer = userRepository.findByUsername("batch_trainer_test")
                .orElseGet(() -> {
                    User u = new User();
                    u.setUsername("batch_trainer_test");
                    u.setPasswordHash(passwordEncoder.encode("Password@123"));
                    u.setFullName("Batch Trainer Tester");
                    u.setEmail("batch_trainer@rbginstitute.com");
                    u.setActive(true);
                    u.setRoles(new HashSet<>());
                    return u;
                });
        trainer.getRoles().clear();
        trainer.getRoles().add(trainerRole);
        userRepository.save(trainer);

        // Setup Active Course
        activeCourse = courseRepository.findByCourseName("Java Full Stack Test Course")
                .orElseGet(() -> {
                    Course c = new Course();
                    c.setCourseName("Java Full Stack Test Course");
                    c.setDuration("6 Months");
                    c.setFee(new BigDecimal("45000.00"));
                    c.setActive(true);
                    return courseRepository.save(c);
                });

        // Setup Inactive Course
        inactiveCourse = courseRepository.findByCourseName("Archived Pascal Course")
                .orElseGet(() -> {
                    Course c = new Course();
                    c.setCourseName("Archived Pascal Course");
                    c.setDuration("2 Months");
                    c.setFee(new BigDecimal("10000.00"));
                    c.setActive(false);
                    return courseRepository.save(c);
                });

        // Authenticate Admin
        MvcResult adminResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("batch_admin_test", "Password@123"))))
                .andExpect(status().isOk())
                .andReturn();
        adminToken = objectMapper.readTree(adminResult.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();

        // Authenticate Trainer
        MvcResult trainerResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("batch_trainer_test", "Password@123"))))
                .andExpect(status().isOk())
                .andReturn();
        trainerToken = objectMapper.readTree(trainerResult.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();
    }

    @Test
    @DisplayName("Should create batch with positive batch number under active course")
    void testCreateBatchSuccess() throws Exception {
        CreateBatchRequest request = CreateBatchRequest.builder()
                .batchNumber(7601)
                .batchName("Morning Java Batch 7601")
                .courseId(activeCourse.getId())
                .startDate(LocalDate.of(2026, 9, 15))
                .endDate(LocalDate.of(2027, 3, 15))
                .timing("10:00 AM - 12:00 PM")
                .trainerName("John Doe")
                .status(BatchStatus.ACTIVE)
                .build();

        mockMvc.perform(post("/api/batches")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.batchNumber", is(7601)))
                .andExpect(jsonPath("$.data.batchName", is("Morning Java Batch 7601")))
                .andExpect(jsonPath("$.data.courseName", is("Java Full Stack Test Course")))
                .andExpect(jsonPath("$.data.status", is("ACTIVE")));
    }

    @Test
    @DisplayName("Should reject duplicate batch number")
    void testDuplicateBatchNumberRejected() throws Exception {
        Batch existing = new Batch();
        existing.setBatchNumber(7602);
        existing.setBatchName("Existing Batch 7602");
        existing.setCourse(activeCourse);
        existing.setStartDate(LocalDate.of(2026, 9, 1));
        existing.setTiming("08:00 AM - 10:00 AM");
        existing.setStatus(BatchStatus.ACTIVE);
        batchRepository.save(existing);

        CreateBatchRequest duplicateRequest = CreateBatchRequest.builder()
                .batchNumber(7602) // duplicate
                .batchName("Another Batch 7602")
                .courseId(activeCourse.getId())
                .startDate(LocalDate.of(2026, 10, 1))
                .timing("02:00 PM - 04:00 PM")
                .status(BatchStatus.PLANNED)
                .build();

        mockMvc.perform(post("/api/batches")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(duplicateRequest)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success", is(false)))
                .andExpect(jsonPath("$.message", containsString("already exists")));
    }

    @Test
    @DisplayName("Should reject batch creation under inactive course")
    void testRejectBatchForInactiveCourse() throws Exception {
        CreateBatchRequest request = CreateBatchRequest.builder()
                .batchNumber(7603)
                .batchName("Batch under inactive course")
                .courseId(inactiveCourse.getId())
                .startDate(LocalDate.of(2026, 9, 15))
                .timing("10:00 AM - 12:00 PM")
                .build();

        mockMvc.perform(post("/api/batches")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success", is(false)))
                .andExpect(jsonPath("$.message", containsString("inactive course")));
    }

    @Test
    @DisplayName("Should reject batch when endDate is before startDate")
    void testRejectInvalidDateRange() throws Exception {
        CreateBatchRequest request = CreateBatchRequest.builder()
                .batchNumber(7604)
                .batchName("Invalid Date Batch")
                .courseId(activeCourse.getId())
                .startDate(LocalDate.of(2026, 10, 15))
                .endDate(LocalDate.of(2026, 9, 15)) // endDate before startDate
                .timing("10:00 AM - 12:00 PM")
                .build();

        mockMvc.perform(post("/api/batches")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success", is(false)));
    }

    @Test
    @DisplayName("Should update batch status correctly")
    void testUpdateBatchStatus() throws Exception {
        Batch batch = new Batch();
        batch.setBatchNumber(7605);
        batch.setBatchName("Lifecycle Batch 7605");
        batch.setCourse(activeCourse);
        batch.setStartDate(LocalDate.of(2026, 9, 1));
        batch.setTiming("04:00 PM - 06:00 PM");
        batch.setStatus(BatchStatus.PLANNED);
        Batch saved = batchRepository.save(batch);

        BatchStatusUpdateRequest statusRequest = new BatchStatusUpdateRequest(BatchStatus.ACTIVE);

        mockMvc.perform(patch("/api/batches/" + saved.getId() + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(statusRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.status", is("ACTIVE")));
    }

    @Test
    @DisplayName("Trainer can view batches but cannot create batches")
    void testTrainerBatchPermissions() throws Exception {
        // Trainer can view batches
        mockMvc.perform(get("/api/batches")
                        .header("Authorization", "Bearer " + trainerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)));

        // Trainer cannot create batch (403 Forbidden)
        CreateBatchRequest request = CreateBatchRequest.builder()
                .batchNumber(7606)
                .batchName("Unauthorized Batch Attempt")
                .courseId(activeCourse.getId())
                .startDate(LocalDate.of(2026, 9, 1))
                .timing("10:00 AM - 12:00 PM")
                .build();

        mockMvc.perform(post("/api/batches")
                        .header("Authorization", "Bearer " + trainerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isForbidden());
    }
}
