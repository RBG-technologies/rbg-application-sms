package com.rbg.institute.service;

import com.rbg.institute.dto.role.RoleDto;
import com.rbg.institute.dto.role.UpdateRolePermissionsRequest;

import java.util.List;

public interface RoleService {

    List<RoleDto> getAllRoles();

    RoleDto getRoleById(Long id);

    RoleDto updateRolePermissions(Long roleId, UpdateRolePermissionsRequest request, Long currentUserId, String ipAddress);
}
