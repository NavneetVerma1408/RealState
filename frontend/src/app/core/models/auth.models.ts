export interface LoginRequest {
  email: string;
  password: string;
}

export interface AdminUser {
  id: number;
  fullName: string;
  email: string;
  role: string;
}

export interface AuthResponse {
  accessToken: string;
  expiresAt: string;
  user: AdminUser;
}
