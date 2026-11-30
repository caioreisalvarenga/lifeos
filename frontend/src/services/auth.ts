import { api } from '../lib/api';
import type { AuthResponse, User } from '../types';

export const authService = {
  async login(email: string, password: string) {
    const { data } = await api.post<AuthResponse>('/auth/login', { email, password });
    return data;
  },

  async register(name: string, email: string, password: string) {
    const { data } = await api.post<AuthResponse>('/auth/register', { name, email, password });
    return data;
  },

  async me() {
    const { data } = await api.get<{ user: User }>('/auth/me');
    return data.user;
  },
};
