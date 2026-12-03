package com.rbg.institute.config;

import com.rbg.institute.entity.Role;
import com.rbg.institute.entity.User;
import com.rbg.institute.repository.RoleRepository;
import com.rbg.institute.repository.StudentRepository;
import com.rbg.institute.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.HashSet;
import java.util.Optional;
import java.util.Set;

@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final StudentRepository studentRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.seed-demo-users:true}")
    private boolean seedDemoUsers;

    @Value("${app.initial-admin.username:admin}")
    private String adminUsername;

    @Value("${app.initial-admin.password:Admin@123}")
    private String adminPassword;

    @Value("${app.initial-admin.email:admin@rbginstitute.com}")
    private String adminEmail;

    @Override
    @Transactional
    public void run(String... args) {
        initializeAdminUser();
        if (seedDemoUsers) {
            initializeStaffUsers();
        } else {
            log.info("Demo user seeding is disabled (production profile mode).");
        }
    }

    private void initializeAdminUser() {
        if (!userRepository.existsByUsername(adminUsername)) {
            if (adminPassword == null || adminPassword.isBlank()) {
                log.warn("Initial admin password not configured. Skipping automatic Super Admin user initialization.");
                return;
            }
            Optional<Role> superAdminRole = roleRepository.findByRoleName("SUPER_ADMIN");
            if (superAdminRole.isPresent()) {
                User admin = new User();
                admin.setUsername(adminUsername);
                admin.setPasswordHash(passwordEncoder.encode(adminPassword));
                admin.setFullName("Super Administrator");
                admin.setEmail(adminEmail);
                admin.setPhone("9876543210");
                admin.setActive(true);
                admin.setRoles(Collections.singleton(superAdminRole.get()));

                userRepository.save(admin);
                log.info("Initialized Super Admin user: {}", adminUsername);
            } else {
                log.warn("SUPER_ADMIN role not found. Ensure Flyway migrations have executed.");
            }
        }
    }

    private void initializeStaffUsers() {
        createStaffUserIfAbsent("john", "John Doe (Trainer)", "john.trainer@rbginstitute.com", "TRAINER");
        createStaffUserIfAbsent("priya", "Priya Sharma (Accounts)", "priya.accounts@rbginstitute.com", "ACCOUNTS");
        createStaffUserIfAbsent("rahul", "Rahul Verma (Placement)", "rahul.placement@rbginstitute.com", "PLACEMENT");
        createStaffUserIfAbsent("viewer01", "Institute Auditor (Viewer)", "auditor@rbginstitute.com", "VIEWER");
        createStaffUserIfAbsent("student01", "Demo Student", "student01@rbginstitute.com", "STUDENT");
        userRepository.findByUsername("student01").ifPresent(user -> {
            if (studentRepository.findByUserId(user.getId()).isEmpty()) {
                studentRepository.findByEmail(user.getEmail())
                        .or(() -> studentRepository.findAll().stream().filter(s -> s.getUser() == null).findFirst())
                        .ifPresent(s -> {
                            s.setUser(user);
                            studentRepository.save(s);
                            log.info("Mapped student {} to demo student user {}", s.getStudentCode(), user.getUsername());
                        });
            }
        });
    }

    private void createStaffUserIfAbsent(String username, String fullName, String email, String roleName) {
        if (!userRepository.existsByUsername(username)) {
            roleRepository.findByRoleName(roleName).ifPresent(role -> {
                User user = new User();
                user.setUsername(username);
                user.setPasswordHash(passwordEncoder.encode(adminPassword)); // Default Admin@123 for demo
                user.setFullName(fullName);
                user.setEmail(email);
                user.setActive(true);
                Set<Role> roles = new HashSet<>();
                roles.add(role);
                user.setRoles(roles);
                userRepository.save(user);
                log.info("Initialized staff user: {} with role: {}", username, roleName);
            });
        }
    }
}
