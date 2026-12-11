package com.rbg.institute.security;

import com.rbg.institute.entity.Student;
import com.rbg.institute.repository.StudentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Component;

import java.util.Optional;

@Component
@RequiredArgsConstructor
public class StudentIdentityResolver {

    private final StudentRepository studentRepository;

    public Student requireStudent(CustomUserDetails userDetails) {
        return findStudent(userDetails)
                .orElseThrow(() -> new AccessDeniedException(
                        "No student profile linked to user account: " + (userDetails != null ? userDetails.getUsername() : "anonymous")
                ));
    }

    public Optional<Student> findStudent(CustomUserDetails userDetails) {
        if (userDetails == null) {
            return Optional.empty();
        }
        if (userDetails.getId() != null) {
            Optional<Student> byUserId = studentRepository.findByUserId(userDetails.getId());
            if (byUserId.isPresent()) {
                return byUserId;
            }
        }
        if (userDetails.getUsername() != null) {
            Optional<Student> byCode = studentRepository.findByStudentCode(userDetails.getUsername());
            if (byCode.isPresent()) {
                return byCode;
            }
        }
        if (userDetails.getEmail() != null) {
            return studentRepository.findByEmail(userDetails.getEmail());
        }
        return Optional.empty();
    }

    public boolean isSuperAdmin(CustomUserDetails userDetails) {
        if (userDetails == null || userDetails.getAuthorities() == null) {
            return false;
        }
        return userDetails.getAuthorities().stream()
                .anyMatch(a -> "ROLE_SUPER_ADMIN".equals(a.getAuthority()));
    }
}

