import { apiClient } from './client';
import { ApiResponse, Permission, Role } from '../types/auth';

export const roleApi = {
  getRoles: async (): Promise<ApiResponse<Role[]>> => {
    const res = await apiClient.get<ApiResponse<Role[]>>('/roles');
    return res.data;
  },

  getPermissions: async (): Promise<ApiResponse<Permission[]>> => {
    const res = await apiClient.get<ApiResponse<Permission[]>>('/permissions');
    return res.data;
  },

  updateRolePermissions: async (roleId: number, permissionIds: number[]): Promise<ApiResponse<Role>> => {
    const res = await apiClient.put<ApiResponse<Role>>(`/roles/${roleId}/permissions`, { permissionIds });
    return res.data;
  },
};
