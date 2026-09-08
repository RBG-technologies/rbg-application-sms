package com.rbg.institute.service;

import com.rbg.institute.dto.user.CreateUserRequest;
import com.rbg.institute.dto.user.ResetPasswordRequest;
import com.rbg.institute.dto.user.UpdateUserRequest;
import com.rbg.institute.dto.user.UserDto;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface UserService {

    Page<UserDto> getUsers(String search, Pageable pageable);

    UserDto getUserById(Long id);

    UserDto createUser(CreateUserRequest request, Long currentUserId, String ipAddress);

    UserDto updateUser(Long id, UpdateUserRequest request, Long currentUserId, String ipAddress);

    void updateUserStatus(Long id, boolean active, Long currentUserId, String ipAddress);

    void deleteUser(Long id, Long currentUserId, String ipAddress);

    void resetPassword(Long id, ResetPasswordRequest request, Long currentUserId, String ipAddress);
}
