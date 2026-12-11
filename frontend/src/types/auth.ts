export interface User {
  id: number;
  username: string;
  fullName: string;
  email: string;
  phone?: string;
  active: boolean;
  mustChangePassword?: boolean;
  roles: string[];
  permissions: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface LoginResponseData {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  user: User;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  errors?: string[];
  timestamp?: string;
}

export interface Role {
  id: number;
  roleName: string;
  description?: string;
  permissions: string[];
}

export interface Permission {
  id: number;
  permissionName: string;
  description?: string;
}
