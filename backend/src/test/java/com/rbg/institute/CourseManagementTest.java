package com.rbg.institute;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.rbg.institute.dto.auth.LoginRequest;
import com.rbg.institute.dto.course.CreateCourseRequest;
import com.rbg.institute.dto.course.UpdateCourseRequest;
import com.rbg.institute.entity.Course;
import com.rbg.institute.entity.Role;
import com.rbg.institute.entity.User;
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
import java.util.HashSet;
import java.util.Map;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
class CourseManagementTest {

    @Autowired
    private MockMvc mockMvc;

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

    @BeforeEach
    void setUp() throws Exception {
        Role adminRole = roleRepository.findByRoleName("ADMIN").orElseThrow();
        Role trainerRole = roleRepository.findByRoleName("TRAINER").orElseThrow();

        // Admin User
        User admin = userRepository.findByUsername("course_admin_test")
                .orElseGet(() -> {
                    User u = new User();
                    u.setUsername("course_admin_test");
                    u.setPasswordHash(passwordEncoder.encode("Password@123"));
                    u.setFullName("Course Admin Tester");
                    u.setEmail("course_admin@rbginstitute.com");
                    u.setActive(true);
                    u.setRoles(new HashSet<>());
                    return u;
                });
        admin.getRoles().clear();
        admin.getRoles().add(adminRole);
        userRepository.save(admin);

        // Trainer User (can view courses, but cannot create or edit)
        User trainer = userRepository.findByUsername("course_trainer_test")
                .orElseGet(() -> {
                    User u = new User();
                    u.setUsername("course_trainer_test");
                    u.setPasswordHash(passwordEncoder.encode("Password@123"));
                    u.setFullName("Course Trainer Tester");
                    u.setEmail("course_trainer@rbginstitute.com");
                    u.setActive(true);
                    u.setRoles(new HashSet<>());
                    return u;
                });
        trainer.getRoles().clear();
        trainer.getRoles().add(trainerRole);
        userRepository.save(trainer);

        // Authenticate Admin
        MvcResult adminResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("course_admin_test", "Password@123"))))
                .andExpect(status().isOk())
                .andReturn();
        adminToken = objectMapper.readTree(adminResult.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();

        // Authenticate Trainer
        MvcResult trainerResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("course_trainer_test", "Password@123"))))
                .andExpect(status().isOk())
                .andReturn();
        trainerToken = objectMapper.readTree(trainerResult.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();
    }

    @Test
    @DisplayName("Should create course with valid data when user has COURSE_CREATE permission")
    void testCreateCourseSuccess() throws Exception {
        CreateCourseRequest request = CreateCourseRequest.builder()
                .courseName("Python Full Stack Specialization")
                .description("Python, Django, FastAPI, React")
                .duration("6 Months")
                .fee(new BigDecimal("42000.00"))
                .active(true)
                .build();

        mockMvc.perform(post("/api/courses")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.courseName", is("Python Full Stack Specialization")))
                .andExpect(jsonPath("$.data.duration", is("6 Months")))
                .andExpect(jsonPath("$.data.fee", is(42000.00)))
                .andExpect(jsonPath("$.data.active", is(true)));
    }

    @Test
    @DisplayName("Should reject course with duplicate name (case-insensitive)")
    void testDuplicateCourseNameRejected() throws Exception {
        Course course = new Course();
        course.setCourseName("DevOps & Cloud Engineering");
        course.setDuration("4 Months");
        course.setFee(new BigDecimal("35000.00"));
        course.setActive(true);
        courseRepository.save(course);

        CreateCourseRequest duplicateRequest = CreateCourseRequest.builder()
                .courseName("devops & cloud engineering") // lowercase duplicate
                .duration("4 Months")
                .fee(new BigDecimal("35000.00"))
                .active(true)
                .build();

        mockMvc.perform(post("/api/courses")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(duplicateRequest)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success", is(false)))
                .andExpect(jsonPath("$.message", containsString("already exists")));
    }

    @Test
    @DisplayName("Should reject course creation with blank name or negative fee")
    void testCourseValidationConstraints() throws Exception {
        CreateCourseRequest invalidRequest = CreateCourseRequest.builder()
                .courseName("   ") // Blank name
                .duration("")      // Blank duration
                .fee(new BigDecimal("-500.00")) // Negative fee
                .build();

        mockMvc.perform(post("/api/courses")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidRequest)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success", is(false)));
    }

    @Test
    @DisplayName("Should update course details when user has COURSE_UPDATE permission")
    void testUpdateCourseSuccess() throws Exception {
        Course course = new Course();
        course.setCourseName("Data Science & ML");
        course.setDuration("6 Months");
        course.setFee(new BigDecimal("50000.00"));
        course.setActive(true);
        Course saved = courseRepository.save(course);

        UpdateCourseRequest updateRequest = UpdateCourseRequest.builder()
                .courseName("Data Science, AI & Machine Learning")
                .description("Updated syllabus with Generative AI")
                .duration("8 Months")
                .fee(new BigDecimal("55000.00"))
                .build();

        mockMvc.perform(put("/api/courses/" + saved.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.courseName", is("Data Science, AI & Machine Learning")))
                .andExpect(jsonPath("$.data.fee", is(55000.00)));
    }

    @Test
    @DisplayName("Should toggle course active status")
    void testToggleCourseStatus() throws Exception {
        Course course = new Course();
        course.setCourseName("Legacy C++ Systems");
        course.setDuration("3 Months");
        course.setFee(new BigDecimal("20000.00"));
        course.setActive(true);
        Course saved = courseRepository.save(course);

        mockMvc.perform(patch("/api/courses/" + saved.getId() + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("active", false))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.active", is(false)));
    }

    @Test
    @DisplayName("Trainer can view courses but is forbidden from creating courses")
    void testCoursePermissionsEnforcement() throws Exception {
        // Trainer can view courses
        mockMvc.perform(get("/api/courses")
                        .header("Authorization", "Bearer " + trainerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)));

        // Trainer cannot create course (403 Forbidden)
        CreateCourseRequest request = CreateCourseRequest.builder()
                .courseName("Unauthorized Course Attempt")
                .duration("3 Months")
                .fee(new BigDecimal("15000.00"))
                .build();

        mockMvc.perform(post("/api/courses")
                        .header("Authorization", "Bearer " + trainerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isForbidden());
    }
}
