import bcrypt from 'bcryptjs';
import type { User } from '@prisma/client';
import { HttpError } from '../utils/httpError';
import type { ISettingsRepository } from '../repositories/ISettingsRepository';
import type { ImportDataDTO } from '../validators/settingsValidator';

function publicSettings(user: User) {
  return {
    profile: { id: user.id, name: user.name, email: user.email, bio: user.bio, createdAt: user.createdAt },
    preferences: { timezone: user.timezone, locale: user.locale, weekStart: user.weekStart, dateFormat: user.dateFormat },
    notifications: { emailNotifications: user.emailNotifications, goalReminders: user.goalReminders, weeklyDigest: user.weeklyDigest, productUpdates: user.productUpdates },
  };
}

export interface ISettingsService {
  getSettings(userId: string): Promise<any>;
  updateProfile(userId: string, data: any): Promise<any>;
  updatePassword(userId: string, data: any): Promise<any>;
  updatePreferences(userId: string, data: any): Promise<any>;
  updateNotifications(userId: string, data: any): Promise<any>;
  exportData(userId: string): Promise<any>;
  importData(userId: string, data: ImportDataDTO): Promise<any>;
  resetWorkspace(userId: string): Promise<any>;
  deleteAccount(userId: string, password: string): Promise<any>;
}

export class SettingsService implements ISettingsService {
  constructor(private readonly settingsRepository: ISettingsRepository) {}

  private async requireUser(userId: string): Promise<User> {
    const user = await this.settingsRepository.findUser(userId);
    if (!user) throw new HttpError(404, 'User not found.');
    return user;
  }

  async getSettings(userId: string) { return publicSettings(await this.requireUser(userId)); }

  async updateProfile(userId: string, data: any) {
    if (await this.settingsRepository.findEmailInUse(data.email, userId)) {
      throw new HttpError(409, 'This email is already in use by another account.');
    }
    const user = await this.settingsRepository.updateUser(userId, { name: data.name, email: data.email, bio: data.bio ?? '' });
    return publicSettings(user);
  }

  async updatePassword(userId: string, data: any) {
    const user = await this.requireUser(userId);
    if (!(await bcrypt.compare(data.currentPassword, user.passwordHash))) throw new HttpError(400, 'The current password is incorrect.');
    const passwordHash = await bcrypt.hash(data.newPassword, 10);
    await this.settingsRepository.updateUser(userId, { passwordHash });
    return { message: 'Senha atualizada com sucesso.' };
  }

  async updatePreferences(userId: string, data: any) { return publicSettings(await this.settingsRepository.updateUser(userId, data)); }
  async updateNotifications(userId: string, data: any) { return publicSettings(await this.settingsRepository.updateUser(userId, data)); }

  async exportData(userId: string) {
    const user = await this.requireUser(userId);
    const { pages, goals, notes, fslItems } = await this.settingsRepository.exportWorkspace(userId);
    return {
      exportedAt: new Date().toISOString(),
      account: { id: user.id, name: user.name, email: user.email, bio: user.bio, createdAt: user.createdAt },
      counts: { pages: pages.length, goals: goals.length, notes: notes.length, fslItems: fslItems.length },
      pages, goals, notes, fslItems,
    };
  }

  async importData(userId: string, data: ImportDataDTO) {
    const hasContent = data.pages.length > 0 || data.goals.length > 0 || data.notes.length > 0 || data.fslItems.length > 0;
    if (!hasContent) throw new HttpError(400, 'The import file does not contain data to import.');
    const summary = await this.settingsRepository.importWorkspace(userId, data);
    return { message: 'Import completed successfully.', ...summary };
  }

  async resetWorkspace(userId: string) {
    await this.settingsRepository.resetWorkspace(userId);
    return { message: 'Workspace cleared. Pages, goals, notes, and FSL were removed.' };
  }

  async deleteAccount(userId: string, password: string) {
    const user = await this.requireUser(userId);
    if (!(await bcrypt.compare(password, user.passwordHash))) throw new HttpError(400, 'The password is incorrect.');
    await this.settingsRepository.deleteAccount(userId);
    return { message: 'Account deleted successfully.' };
  }
}
