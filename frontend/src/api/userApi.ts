import { apiClient } from './client';
import { ApiResponse, User } from '../types/auth';

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export interface CreateUserData {
  username: string;
  password: string;
  fullName: string;
  email: string;
  phone?: string;
  roleIds: number[];
}

export interface UpdateUserData {
  fullName: string;
  email: string;
  phone?: string;
  roleIds: number[];
  active?: boolean;
}

export const userApi = {
  getUsers: async (search = '', page = 0, size = 20): Promise<ApiResponse<PageResponse<User>>> => {
    const res = await apiClient.get<ApiResponse<PageResponse<User>>>('/users', {
      params: { search, page, size },
    });
    return res.data;
  },

  getUserById: async (id: number): Promise<ApiResponse<User>> => {
    const res = await apiClient.get<ApiResponse<User>>(`/users/${id}`);
    return res.data;
  },

  createUser: async (data: CreateUserData): Promise<ApiResponse<User>> => {
    const res = await apiClient.post<ApiResponse<User>>('/users', data);
    return res.data;
  },

  updateUser: async (id: number, data: UpdateUserData): Promise<ApiResponse<User>> => {
    const res = await apiClient.put<ApiResponse<User>>(`/users/${id}`, data);
    return res.data;
  },

  updateUserStatus: async (id: number, active: boolean): Promise<ApiResponse<void>> => {
    const res = await apiClient.patch<ApiResponse<void>>(`/users/${id}/status`, { active });
    return res.data;
  },

  deleteUser: async (id: number): Promise<ApiResponse<void>> => {
    const res = await apiClient.delete<ApiResponse<void>>(`/users/${id}`);
    return res.data;
  },

  resetPassword: async (id: number, newPassword: string): Promise<ApiResponse<void>> => {
    const res = await apiClient.post<ApiResponse<void>>(`/users/${id}/reset-password`, { newPassword });
    return res.data;
  },
};
