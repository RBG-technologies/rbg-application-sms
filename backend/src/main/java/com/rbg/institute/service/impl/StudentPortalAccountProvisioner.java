package com.rbg.institute.service.impl;

import com.rbg.institute.entity.Role;
import com.rbg.institute.entity.Student;
import com.rbg.institute.entity.User;
import com.rbg.institute.repository.RoleRepository;
import com.rbg.institute.repository.StudentRepository;
import com.rbg.institute.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.security.SecureRandom;
import java.util.HashSet;
import java.util.Optional;
import java.util.Set;

/**
 * Shared helper that provisions and resets linked STUDENT portal accounts
 * with temporary credentials and mandatory first-login password change.
 */
@Component
@RequiredArgsConstructor
public class StudentPortalAccountProvisioner {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final StudentRepository studentRepository;
    private final PasswordEncoder passwordEncoder;

    public record ProvisionedCredentials(String username, String rawPassword, boolean newlyCreated) {}

    public Optional<ProvisionedCredentials> provisionAccountForNewStudent(
            Student student,
            Long currentUserId,
            String customPassword
    ) {
        if (student == null || student.getUser() != null) {
            return Optional.empty();
        }
        Optional<Role> studentRoleOpt = roleRepository.findByRoleName("STUDENT");
        if (studentRoleOpt.isEmpty()) {
            return Optional.empty();
        }

        String username = generateUniqueUsername(student.getStudentCode());
        String email = resolveUniqueUserEmail(student);
        String rawPassword = StringUtils.hasText(customPassword) && customPassword.trim().length() >= 8
                ? customPassword.trim()
                : generateTemporaryPassword();

        User user = new User();
        user.setUsername(username);
        user.setFullName(student.getFullName());
        user.setEmail(email);
        user.setPhone(student.getPhone());
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setActive(true);
        user.setMustChangePassword(true);
        user.setRoles(new HashSet<>(Set.of(studentRoleOpt.get())));
        user.setCreatedBy(currentUserId);
        user.setUpdatedBy(currentUserId);

        User savedUser = userRepository.save(user);
        student.setUser(savedUser);
        studentRepository.save(student);

        return Optional.of(new ProvisionedCredentials(savedUser.getUsername(), rawPassword, true));
    }

    public ProvisionedCredentials resetOrCreatePortalCredentials(Student student, Long currentUserId) {
        if (student.getUser() == null) {
            return provisionAccountForNewStudent(student, currentUserId, null)
                    .orElseThrow(() -> new IllegalStateException("STUDENT role is not configured in database."));
        }

        User user = student.getUser();
        String rawPassword = generateTemporaryPassword();
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setMustChangePassword(true);
        user.setActive(true);
        user.setUpdatedBy(currentUserId);

        Role studentRole = roleRepository.findByRoleName("STUDENT").orElse(null);
        if (studentRole != null) {
            Set<Role> roles = user.getRoles() != null ? new HashSet<>(user.getRoles()) : new HashSet<>();
            if (roles.stream().noneMatch(r -> "STUDENT".equals(r.getRoleName()))) {
                roles.add(studentRole);
                user.setRoles(roles);
            }
        }

        User savedUser = userRepository.save(user);
        return new ProvisionedCredentials(savedUser.getUsername(), rawPassword, false);
    }

    public String generateTemporaryPassword() {
        int digits = 1000 + RANDOM.nextInt(9000);
        char c1 = UPPER.charAt(RANDOM.nextInt(UPPER.length()));
        char c2 = UPPER.charAt(RANDOM.nextInt(UPPER.length()));
        return "Rbg@" + digits + c1 + c2;
    }

    private String generateUniqueUsername(String baseCode) {
        String candidate = StringUtils.hasText(baseCode) ? baseCode.trim() : "RBGSTU" + (1000 + RANDOM.nextInt(9000));
        if (!userRepository.existsByUsername(candidate)) {
            return candidate;
        }
        for (int i = 1; i <= 50; i++) {
            String alt = candidate + "_" + (10 + RANDOM.nextInt(90));
            if (!userRepository.existsByUsername(alt)) {
                return alt;
            }
        }
        return candidate + "_" + System.currentTimeMillis();
    }

    private String resolveUniqueUserEmail(Student student) {
        String primary = student.getEmail() != null ? student.getEmail().trim().toLowerCase() : null;
        if (StringUtils.hasText(primary) && !userRepository.existsByEmail(primary)) {
            return primary;
        }
        String fallbackBase = student.getStudentCode().toLowerCase() + "@student.rbgtechnologies.com";
        if (!userRepository.existsByEmail(fallbackBase)) {
            return fallbackBase;
        }
        return student.getStudentCode().toLowerCase() + "." + System.currentTimeMillis() + "@student.rbgtechnologies.com";
    }
}

