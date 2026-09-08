package com.rbg.institute.service.impl;

import com.rbg.institute.dto.user.CreateUserRequest;
import com.rbg.institute.dto.user.ResetPasswordRequest;
import com.rbg.institute.dto.user.UpdateUserRequest;
import com.rbg.institute.dto.user.UserDto;
import com.rbg.institute.entity.Role;
import com.rbg.institute.entity.User;
import com.rbg.institute.exception.ConflictException;
import com.rbg.institute.exception.ResourceNotFoundException;
import com.rbg.institute.repository.RoleRepository;
import com.rbg.institute.repository.UserRepository;
import com.rbg.institute.service.AuditService;
import com.rbg.institute.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;

    @Override
    @Transactional(readOnly = true)
    public Page<UserDto> getUsers(String search, Pageable pageable) {
        return userRepository.searchUsers(search, pageable).map(this::mapToUserDto);
    }

    @Override
    @Transactional(readOnly = true)
    public UserDto getUserById(Long id) {
        User user = userRepository.findByIdWithRolesAndPermissions(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + id));
        return mapToUserDto(user);
    }

    @Override
    @Transactional
    public UserDto createUser(CreateUserRequest request, Long currentUserId, String ipAddress) {
        if (userRepository.existsByUsername(request.getUsername().trim())) {
            throw new ConflictException("Username is already taken: " + request.getUsername());
        }

        if (userRepository.existsByEmail(request.getEmail().trim())) {
            throw new ConflictException("Email is already in use: " + request.getEmail());
        }

        List<Role> roles = roleRepository.findAllById(request.getRoleIds());
        if (roles.isEmpty()) {
            throw new IllegalArgumentException("Invalid role IDs provided. At least one valid role is required.");
        }

        User user = new User();
        user.setUsername(request.getUsername().trim());
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setFullName(request.getFullName().trim());
        user.setEmail(request.getEmail().trim());
        user.setPhone(request.getPhone() != null ? request.getPhone().trim() : null);
        user.setActive(true);
        user.setCreatedBy(currentUserId);
        user.setRoles(new HashSet<>(roles));

        User savedUser = userRepository.save(user);

        auditService.logEvent(currentUserId, "USER_CREATED", "USER", savedUser.getId().toString(), null, savedUser.getUsername(), ipAddress);

        return mapToUserDto(savedUser);
    }

    @Override
    @Transactional
    public UserDto updateUser(Long id, UpdateUserRequest request, Long currentUserId, String ipAddress) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + id));

        // Check email uniqueness if modified
        if (!user.getEmail().equalsIgnoreCase(request.getEmail().trim()) && userRepository.existsByEmail(request.getEmail().trim())) {
            throw new ConflictException("Email is already in use: " + request.getEmail());
        }

        List<Role> newRoles = roleRepository.findAllById(request.getRoleIds());
        if (newRoles.isEmpty()) {
            throw new IllegalArgumentException("At least one valid role is required.");
        }

        // Safeguard: Check if removing SUPER_ADMIN from last active SUPER_ADMIN
        boolean wasSuperAdmin = user.getRoles().stream().anyMatch(r -> "SUPER_ADMIN".equals(r.getRoleName()));
        boolean willBeSuperAdmin = newRoles.stream().anyMatch(r -> "SUPER_ADMIN".equals(r.getRoleName()));
        if (wasSuperAdmin && !willBeSuperAdmin && userRepository.countActiveSuperAdmins() <= 1) {
            throw new ConflictException("Cannot remove SUPER_ADMIN role from the last active Super Administrator.");
        }

        user.setFullName(request.getFullName().trim());
        user.setEmail(request.getEmail().trim());
        user.setPhone(request.getPhone() != null ? request.getPhone().trim() : null);
        if (request.getActive() != null) {
            if (wasSuperAdmin && !request.getActive() && userRepository.countActiveSuperAdmins() <= 1) {
                throw new ConflictException("Cannot deactivate the last active Super Administrator.");
            }
            user.setActive(request.getActive());
        }
        user.setRoles(new HashSet<>(newRoles));
        user.setUpdatedBy(currentUserId);

        User updatedUser = userRepository.save(user);

        auditService.logEvent(currentUserId, "USER_UPDATED", "USER", updatedUser.getId().toString(), null, updatedUser.getUsername(), ipAddress);

        return mapToUserDto(updatedUser);
    }

    @Override
    @Transactional
    public void updateUserStatus(Long id, boolean active, Long currentUserId, String ipAddress) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + id));

        boolean isSuperAdmin = user.getRoles().stream().anyMatch(r -> "SUPER_ADMIN".equals(r.getRoleName()));
        if (isSuperAdmin && !active && userRepository.countActiveSuperAdmins() <= 1) {
            throw new ConflictException("Cannot deactivate the last active Super Administrator.");
        }

        user.setActive(active);
        user.setUpdatedBy(currentUserId);
        userRepository.save(user);

        String action = active ? "USER_ACTIVATED" : "USER_DEACTIVATED";
        auditService.logEvent(currentUserId, action, "USER", user.getId().toString(), null, "Active: " + active, ipAddress);
    }

    @Override
    @Transactional
    public void deleteUser(Long id, Long currentUserId, String ipAddress) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + id));

        boolean isSuperAdmin = user.getRoles().stream().anyMatch(r -> "SUPER_ADMIN".equals(r.getRoleName()));
        if (isSuperAdmin && userRepository.countActiveSuperAdmins() <= 1) {
            throw new ConflictException("Cannot delete the last active Super Administrator.");
        }

        // Soft delete / deactivate to preserve historical audit references
        user.setActive(false);
        user.setUpdatedBy(currentUserId);
        userRepository.save(user);

        auditService.logEvent(currentUserId, "USER_DELETED_SOFT", "USER", user.getId().toString(), null, "User soft-deleted", ipAddress);
    }

    @Override
    @Transactional
    public void resetPassword(Long id, ResetPasswordRequest request, Long currentUserId, String ipAddress) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + id));

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        user.setUpdatedBy(currentUserId);
        userRepository.save(user);

        auditService.logEvent(currentUserId, "PASSWORD_RESET", "USER", user.getId().toString(), null, "Password reset by admin", ipAddress);
    }

    private UserDto mapToUserDto(User user) {
        Set<String> roleNames = new HashSet<>();
        Set<String> permissionNames = new HashSet<>();

        if (user.getRoles() != null) {
            for (Role role : user.getRoles()) {
                roleNames.add(role.getRoleName());
                if (role.getPermissions() != null) {
                    permissionNames.addAll(role.getPermissions().stream()
                            .map(p -> p.getPermissionName())
                            .collect(Collectors.toSet()));
                }
            }
        }

        return UserDto.builder()
                .id(user.getId())
                .username(user.getUsername())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .active(user.getActive())
                .roles(roleNames)
                .permissions(permissionNames)
                .createdAt(user.getCreatedAt())
                .updatedAt(user.getUpdatedAt())
                .build();
    }
}
