package com.rbg.institute;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.rbg.institute.dto.auth.ChangePasswordRequest;
import com.rbg.institute.dto.auth.LoginRequest;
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

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
class AuthenticationTest {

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

    @BeforeEach
    void setUp() {
        Role superAdminRole = roleRepository.findByRoleName("SUPER_ADMIN").orElseThrow();
        if (!userRepository.existsByUsername("testadmin")) {
            User user = new User();
            user.setUsername("testadmin");
            user.setPasswordHash(passwordEncoder.encode("Password@123"));
            user.setFullName("Test Admin");
            user.setEmail("testadmin@rbginstitute.com");
            user.setActive(true);
            user.setRoles(new java.util.HashSet<>(java.util.Collections.singleton(superAdminRole)));
            userRepository.save(user);
        }

        if (!userRepository.existsByUsername("inactiveuser")) {
            User inactive = new User();
            inactive.setUsername("inactiveuser");
            inactive.setPasswordHash(passwordEncoder.encode("Password@123"));
            inactive.setFullName("Inactive User");
            inactive.setEmail("inactive@rbginstitute.com");
            inactive.setActive(false);
            inactive.setRoles(new java.util.HashSet<>(java.util.Collections.singleton(superAdminRole)));
            userRepository.save(inactive);
        }
    }

    @Test
    @DisplayName("POST /api/auth/login - Success with valid credentials")
    void testLoginSuccess() throws Exception {
        LoginRequest request = new LoginRequest("testadmin", "Password@123");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.accessToken", notNullValue()))
                .andExpect(jsonPath("$.data.refreshToken", notNullValue()))
                .andExpect(jsonPath("$.data.user.username", is("testadmin")))
                .andExpect(jsonPath("$.data.user.roles", hasItem("SUPER_ADMIN")))
                .andExpect(jsonPath("$.data.user.permissions", hasItem("STUDENT_VIEW")))
                .andExpect(jsonPath("$.data.user.password").doesNotExist())
                .andExpect(jsonPath("$.data.user.passwordHash").doesNotExist());
    }

    @Test
    @DisplayName("POST /api/auth/login - Failure with invalid password returns 401")
    void testLoginInvalidPassword() throws Exception {
        LoginRequest request = new LoginRequest("testadmin", "WrongPassword");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success", is(false)))
                .andExpect(jsonPath("$.message", containsString("Invalid username or password")));
    }

    @Test
    @DisplayName("POST /api/auth/login - Failure with non-existent username returns 401")
    void testLoginNonExistentUser() throws Exception {
        LoginRequest request = new LoginRequest("nonexistent_user", "Password@123");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success", is(false)))
                .andExpect(jsonPath("$.message", containsString("Invalid username or password")));
    }

    @Test
    @DisplayName("POST /api/auth/login - Failure with inactive user returns 401")
    void testLoginInactiveUser() throws Exception {
        LoginRequest request = new LoginRequest("inactiveuser", "Password@123");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success", is(false)))
                .andExpect(jsonPath("$.message", containsString("User account is inactive")));
    }

    @Test
    @DisplayName("GET /api/auth/me - Access with valid token returns current user")
    void testGetCurrentUser() throws Exception {
        LoginRequest loginRequest = new LoginRequest("testadmin", "Password@123");
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andReturn();

        String token = objectMapper.readTree(loginResult.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();

        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.username", is("testadmin")))
                .andExpect(jsonPath("$.data.email", is("testadmin@rbginstitute.com")));
    }

    @Test
    @DisplayName("GET /api/auth/me - Unauthenticated request returns 401")
    void testGetCurrentUserUnauthenticated() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success", is(false)))
                .andExpect(jsonPath("$.message", is("Authentication required")));
    }

    @Test
    @DisplayName("POST /api/auth/change-password - Success with valid current password")
    void testChangePasswordSuccess() throws Exception {
        LoginRequest loginRequest = new LoginRequest("testadmin", "Password@123");
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andReturn();

        String token = objectMapper.readTree(loginResult.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();

        ChangePasswordRequest changeRequest = new ChangePasswordRequest("Password@123", "NewSecret@999");
        mockMvc.perform(post("/api/auth/change-password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(changeRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.message", is("Password changed successfully")));
    }
}
