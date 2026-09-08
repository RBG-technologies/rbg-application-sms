import { apiClient } from './client';
import { ApiResponse, LoginResponseData, User } from '../types/auth';

export const authApi = {
  login: async (username: string, password: string): Promise<ApiResponse<LoginResponseData>> => {
    const res = await apiClient.post<ApiResponse<LoginResponseData>>('/auth/login', { username, password });
    return res.data;
  },

  getCurrentUser: async (): Promise<ApiResponse<User>> => {
    const res = await apiClient.get<ApiResponse<User>>('/auth/me');
    return res.data;
  },

  logout: async (refreshToken?: string): Promise<void> => {
    try {
      await apiClient.post('/auth/logout', { refreshToken });
    } catch {
      // Ignore logout network errors
    } finally {
      localStorage.removeItem('rbg_access_token');
      localStorage.removeItem('rbg_refresh_token');
      localStorage.removeItem('rbg_user');
    }
  },

  changePassword: async (currentPassword: string, newPassword: string): Promise<ApiResponse<void>> => {
    const res = await apiClient.post<ApiResponse<void>>('/auth/change-password', {
      currentPassword,
      newPassword,
    });
    return res.data;
  },
};
