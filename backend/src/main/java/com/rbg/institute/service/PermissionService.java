package com.rbg.institute.service;

import com.rbg.institute.dto.permission.PermissionDto;

import java.util.List;

public interface PermissionService {
    List<PermissionDto> getAllPermissions();
}
