package com.rbg.institute;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.rbg.institute.dto.auth.LoginRequest;
import com.rbg.institute.dto.user.CreateUserRequest;
import com.rbg.institute.entity.Role;
import com.rbg.institute.entity.User;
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

import java.util.Collections;
import java.util.Map;
import java.util.Set;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
class UserAuthorizationTest {

    @Autowired
    private MockMvc mockMvc;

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
    private User superAdminUser;

    @BeforeEach
    void setUp() throws Exception {
        Role superAdminRole = roleRepository.findByRoleName("SUPER_ADMIN").orElseThrow();
        Role trainerRole = roleRepository.findByRoleName("TRAINER").orElseThrow();

        if (!userRepository.existsByUsername("admin_tester")) {
            User admin = new User();
            admin.setUsername("admin_tester");
            admin.setPasswordHash(passwordEncoder.encode("AdminPass@123"));
            admin.setFullName("Admin Tester");
            admin.setEmail("admin_tester@rbginstitute.com");
            admin.setActive(true);
            admin.setRoles(new java.util.HashSet<>(java.util.Collections.singleton(superAdminRole)));
            superAdminUser = userRepository.save(admin);
        } else {
            superAdminUser = userRepository.findByUsername("admin_tester").get();
        }

        if (!userRepository.existsByUsername("trainer_tester")) {
            User trainer = new User();
            trainer.setUsername("trainer_tester");
            trainer.setPasswordHash(passwordEncoder.encode("TrainerPass@123"));
            trainer.setFullName("Trainer Tester");
            trainer.setEmail("trainer_tester@rbginstitute.com");
            trainer.setActive(true);
            trainer.setRoles(new java.util.HashSet<>(java.util.Collections.singleton(trainerRole)));
            userRepository.save(trainer);
        }

        adminToken = obtainToken("admin_tester", "AdminPass@123");
        trainerToken = obtainToken("trainer_tester", "TrainerPass@123");
    }

    private String obtainToken(String username, String password) throws Exception {
        LoginRequest request = new LoginRequest(username, password);
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andReturn();

        return objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();
    }

    @Test
    @DisplayName("GET /api/users - Authorized for SUPER_ADMIN with USER_VIEW permission (200)")
    void testGetUsersAuthorized() throws Exception {
        mockMvc.perform(get("/api/users")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.content").isArray());
    }

    @Test
    @DisplayName("GET /api/users - Forbidden for TRAINER lacking USER_VIEW permission (403)")
    void testGetUsersForbiddenForTrainer() throws Exception {
        mockMvc.perform(get("/api/users")
                        .header("Authorization", "Bearer " + trainerToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.success", is(false)))
                .andExpect(jsonPath("$.message", is("Access denied")));
    }

    @Test
    @DisplayName("POST /api/users - Success creating user with valid details (201)")
    void testCreateUserSuccess() throws Exception {
        Role trainerRole = roleRepository.findByRoleName("TRAINER").orElseThrow();
        CreateUserRequest request = new CreateUserRequest(
                "new_counsellor", "Pass@12345", "New Counsellor",
                "counsellor@test.com", "9876543299", Set.of(trainerRole.getId())
        );

        mockMvc.perform(post("/api/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.username", is("new_counsellor")));
    }

    @Test
    @DisplayName("POST /api/users - Rejection of duplicate username (409)")
    void testCreateUserDuplicateUsername() throws Exception {
        Role trainerRole = roleRepository.findByRoleName("TRAINER").orElseThrow();
        CreateUserRequest request = new CreateUserRequest(
                "admin_tester", "Pass@12345", "Duplicate Admin",
                "diff_email@test.com", "9876543298", Set.of(trainerRole.getId())
        );

        mockMvc.perform(post("/api/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success", is(false)))
                .andExpect(jsonPath("$.message", containsString("Username is already taken")));
    }

    @Test
    @DisplayName("PATCH /api/users/{id}/status - Prevent deactivating the last active SUPER_ADMIN")
    void testPreventDeactivatingLastSuperAdmin() throws Exception {
        // Find single super admin if only 1 exists, or test safeguard
        long superAdminCount = userRepository.countActiveSuperAdmins();
        if (superAdminCount == 1) {
            mockMvc.perform(patch("/api/users/" + superAdminUser.getId() + "/status")
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of("active", false))))
                    .andExpect(status().isConflict())
                    .andExpect(jsonPath("$.success", is(false)))
                    .andExpect(jsonPath("$.message", containsString("Cannot deactivate the last active Super Administrator")));
        }
    }
}
