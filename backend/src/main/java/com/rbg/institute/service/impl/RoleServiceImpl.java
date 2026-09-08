package com.rbg.institute.service.impl;

import com.rbg.institute.dto.role.RoleDto;
import com.rbg.institute.dto.role.UpdateRolePermissionsRequest;
import com.rbg.institute.entity.Permission;
import com.rbg.institute.entity.Role;
import com.rbg.institute.exception.ConflictException;
import com.rbg.institute.exception.ResourceNotFoundException;
import com.rbg.institute.repository.PermissionRepository;
import com.rbg.institute.repository.RoleRepository;
import com.rbg.institute.service.AuditService;
import com.rbg.institute.service.RoleService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class RoleServiceImpl implements RoleService {

    private final RoleRepository roleRepository;
    private final PermissionRepository permissionRepository;
    private final AuditService auditService;

    @Override
    @Transactional(readOnly = true)
    public List<RoleDto> getAllRoles() {
        return roleRepository.findAll().stream()
                .map(this::mapToRoleDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public RoleDto getRoleById(Long id) {
        Role role = roleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Role not found with ID: " + id));
        return mapToRoleDto(role);
    }

    @Override
    @Transactional
    public RoleDto updateRolePermissions(Long roleId, UpdateRolePermissionsRequest request, Long currentUserId, String ipAddress) {
        Role role = roleRepository.findById(roleId)
                .orElseThrow(() -> new ResourceNotFoundException("Role not found with ID: " + roleId));

        if ("SUPER_ADMIN".equalsIgnoreCase(role.getRoleName())) {
            throw new ConflictException("Permissions for SUPER_ADMIN role cannot be curtailed.");
        }

        List<Permission> permissions = permissionRepository.findAllById(request.getPermissionIds());
        role.setPermissions(new HashSet<>(permissions));
        Role updatedRole = roleRepository.save(role);

        auditService.logEvent(currentUserId, "ROLE_PERMISSIONS_UPDATED", "ROLE", roleId.toString(), null, "Updated permissions for: " + role.getRoleName(), ipAddress);

        return mapToRoleDto(updatedRole);
    }

    private RoleDto mapToRoleDto(Role role) {
        return RoleDto.builder()
                .id(role.getId())
                .roleName(role.getRoleName())
                .description(role.getDescription())
                .permissions(role.getPermissions() != null
                        ? role.getPermissions().stream().map(Permission::getPermissionName).collect(Collectors.toSet())
                        : new HashSet<>())
                .createdAt(role.getCreatedAt())
                .updatedAt(role.getUpdatedAt())
                .build();
    }
}
