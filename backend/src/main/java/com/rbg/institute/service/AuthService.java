package com.rbg.institute.service;

import com.rbg.institute.dto.auth.ChangePasswordRequest;
import com.rbg.institute.dto.auth.LoginRequest;
import com.rbg.institute.dto.auth.LoginResponse;
import com.rbg.institute.dto.auth.RefreshTokenRequest;
import com.rbg.institute.dto.user.UserDto;
import com.rbg.institute.security.CustomUserDetails;

public interface AuthService {

    LoginResponse login(LoginRequest request, String ipAddress);

    LoginResponse refreshToken(RefreshTokenRequest request, String ipAddress);

    void logout(String refreshTokenString, Long currentUserId, String ipAddress);

    UserDto getCurrentUser(CustomUserDetails userDetails);

    void changePassword(Long userId, ChangePasswordRequest request, String ipAddress);
}
