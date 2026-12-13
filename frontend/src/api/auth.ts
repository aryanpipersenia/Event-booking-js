import { AuthResponse, User } from '../types';
import { apiRequest } from './client';

export function loginRequest(email: string, password: string): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
}

export function registerRequest(
  name: string,
  email: string,
  password: string,
): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/register', {
    method: 'POST',
    body: { name, email, password },
  });
}

export function fetchProfile(token: string): Promise<{ user: User }> {
  return apiRequest<{ user: User }>('/auth/me', { token });
}
