package com.rbg.institute.service.impl;

import com.rbg.institute.dto.auth.ChangePasswordRequest;
import com.rbg.institute.dto.auth.LoginRequest;
import com.rbg.institute.dto.auth.LoginResponse;
import com.rbg.institute.dto.auth.RefreshTokenRequest;
import com.rbg.institute.dto.user.UserDto;
import com.rbg.institute.entity.RefreshToken;
import com.rbg.institute.entity.Role;
import com.rbg.institute.entity.User;
import com.rbg.institute.exception.ConflictException;
import com.rbg.institute.exception.ResourceNotFoundException;
import com.rbg.institute.repository.RefreshTokenRepository;
import com.rbg.institute.repository.UserRepository;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.security.JwtTokenProvider;
import com.rbg.institute.service.AuditService;
import com.rbg.institute.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.HashSet;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;
    private final AuditService auditService;
    private final com.rbg.institute.security.LoginAttemptService loginAttemptService;

    @Override
    @Transactional
    public LoginResponse login(LoginRequest request, String ipAddress) {
        String identifier = request.getUsername().trim();

        // 1. Brute-force lockout verification
        if (loginAttemptService.isBlocked(identifier)) {
            auditService.logSecurityEvent(null, "LOGIN_BLOCKED_RATE_LIMIT", identifier, ipAddress);
            throw new BadCredentialsException("Account is temporarily locked due to consecutive failed login attempts. Please try again in 15 minutes.");
        }

        User user = userRepository.findByUsernameOrEmailWithRolesAndPermissions(identifier)
                .orElseThrow(() -> {
                    loginAttemptService.loginFailed(identifier);
                    auditService.logSecurityEvent(null, "LOGIN_FAILURE", identifier, ipAddress);
                    return new BadCredentialsException("Invalid username or password");
                });

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            loginAttemptService.loginFailed(identifier);
            auditService.logSecurityEvent(user.getId(), "LOGIN_FAILURE", user.getUsername(), ipAddress);
            throw new BadCredentialsException("Invalid username or password");
        }

        if (!Boolean.TRUE.equals(user.getActive())) {
            auditService.logSecurityEvent(user.getId(), "LOGIN_FAILURE_INACTIVE", user.getUsername(), ipAddress);
            throw new DisabledException("User account is inactive");
        }

        // Reset failed attempt counter upon valid login
        loginAttemptService.loginSucceeded(identifier);

        CustomUserDetails userDetails = new CustomUserDetails(user);
        String accessToken = tokenProvider.generateAccessToken(userDetails);

        // Generate and persist refresh token
        String rawRefreshToken = tokenProvider.generateRefreshTokenString();
        RefreshToken refreshToken = new RefreshToken();
        refreshToken.setUser(user);
        refreshToken.setTokenHash(rawRefreshToken);
        refreshToken.setExpiryDate(Instant.now().plusMillis(tokenProvider.getRefreshTokenExpirationMs()));
        refreshToken.setRevoked(false);
        refreshTokenRepository.save(refreshToken);

        auditService.logSecurityEvent(user.getId(), "LOGIN_SUCCESS", user.getUsername(), ipAddress);

        return LoginResponse.builder()
                .accessToken(accessToken)
                .refreshToken(rawRefreshToken)
                .expiresIn(tokenProvider.getJwtExpirationMs() / 1000)
                .user(mapToUserDto(user))
                .build();
    }

    @Override
    @Transactional
    public LoginResponse refreshToken(RefreshTokenRequest request, String ipAddress) {
        String tokenStr = request.getRefreshToken().trim();

        RefreshToken refreshToken = refreshTokenRepository.findByTokenHash(tokenStr)
                .orElseThrow(() -> new BadCredentialsException("Invalid refresh token"));

        if (refreshToken.isRevoked() || refreshToken.getExpiryDate().isBefore(Instant.now())) {
            throw new BadCredentialsException("Refresh token is expired or revoked");
        }

        User user = userRepository.findByIdWithRolesAndPermissions(refreshToken.getUser().getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new DisabledException("User account is inactive");
        }

        CustomUserDetails userDetails = new CustomUserDetails(user);
        String newAccessToken = tokenProvider.generateAccessToken(userDetails);

        return LoginResponse.builder()
                .accessToken(newAccessToken)
                .refreshToken(tokenStr)
                .expiresIn(tokenProvider.getJwtExpirationMs() / 1000)
                .user(mapToUserDto(user))
                .build();
    }

    @Override
    @Transactional
    public void logout(String refreshTokenString, Long currentUserId, String ipAddress) {
        if (refreshTokenString != null && !refreshTokenString.isBlank()) {
            refreshTokenRepository.findByTokenHash(refreshTokenString).ifPresent(rt -> {
                rt.setRevoked(true);
                refreshTokenRepository.save(rt);
            });
        }
        if (currentUserId != null) {
            userRepository.findById(currentUserId).ifPresent(u ->
                auditService.logSecurityEvent(u.getId(), "LOGOUT", u.getUsername(), ipAddress)
            );
        }
    }

    @Override
    @Transactional(readOnly = true)
    public UserDto getCurrentUser(CustomUserDetails userDetails) {
        User user = userRepository.findByIdWithRolesAndPermissions(userDetails.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + userDetails.getId()));
        return mapToUserDto(user);
    }

    @Override
    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request, String ipAddress) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + userId));

        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPasswordHash())) {
            throw new BadCredentialsException("Current password is incorrect");
        }

        if (passwordEncoder.matches(request.getNewPassword(), user.getPasswordHash())) {
            throw new ConflictException("New password cannot be the same as the current password");
        }

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        user.setMustChangePassword(false);
        userRepository.save(user);

        auditService.logSecurityEvent(user.getId(), "PASSWORD_CHANGED", user.getUsername(), ipAddress);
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
                .mustChangePassword(Boolean.TRUE.equals(user.getMustChangePassword()))
                .roles(roleNames)
                .permissions(permissionNames)
                .createdAt(user.getCreatedAt())
                .updatedAt(user.getUpdatedAt())
                .build();
    }
}
