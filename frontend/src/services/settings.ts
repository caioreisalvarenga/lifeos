import { api } from '../lib/api';
import type {
  AppSettings,
  SettingsNotifications,
  SettingsPreferences,
} from '../types';

export interface ProfileInput {
  name: string;
  email: string;
  bio?: string;
}

export interface PasswordInput {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ImportBackupResult {
  message: string;
  mode: 'merge' | 'replace';
  imported: {
    pages: number;
    goals: number;
    notes: number;
    fslItems?: number;
  };
  skipped: {
    goals: number;
  };
}

export const settingsService = {
  async get() {
    const { data } = await api.get<AppSettings>('/settings');
    return data;
  },

  async updateProfile(input: ProfileInput) {
    const { data } = await api.patch<AppSettings>('/settings/profile', input);
    return data;
  },

  async updatePassword(input: PasswordInput) {
    const { data } = await api.post<{ message: string }>('/settings/password', input);
    return data;
  },

  async updatePreferences(input: SettingsPreferences) {
    const { data } = await api.patch<AppSettings>('/settings/preferences', input);
    return data;
  },

  async updateNotifications(input: SettingsNotifications) {
    const { data } = await api.patch<AppSettings>('/settings/notifications', input);
    return data;
  },

  async exportData() {
    const { data } = await api.get<Blob>('/settings/export', { responseType: 'blob' });
    return data;
  },

  async importData(payload: unknown) {
    const { data } = await api.post<ImportBackupResult>('/settings/import', payload);
    return data;
  },

  async resetWorkspace() {
    const { data } = await api.post<{ message: string }>('/settings/reset');
    return data;
  },

  async deleteAccount(password: string) {
    const { data } = await api.delete<{ message: string }>('/settings/account', {
      data: { password },
    });
    return data;
  },
};
