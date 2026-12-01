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
    if (!user) throw new HttpError(404, 'Usuário não encontrado.');
    return user;
  }

  async getSettings(userId: string) { return publicSettings(await this.requireUser(userId)); }

  async updateProfile(userId: string, data: any) {
    if (await this.settingsRepository.findEmailInUse(data.email, userId)) {
      throw new HttpError(409, 'Este e-mail já está em uso por outra conta.');
    }
    const user = await this.settingsRepository.updateUser(userId, { name: data.name, email: data.email, bio: data.bio ?? '' });
    return publicSettings(user);
  }

  async updatePassword(userId: string, data: any) {
    const user = await this.requireUser(userId);
    if (!(await bcrypt.compare(data.currentPassword, user.passwordHash))) throw new HttpError(400, 'A senha atual está incorreta.');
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
    if (!hasContent) throw new HttpError(400, 'O arquivo de importação não contém dados para importar.');
    const summary = await this.settingsRepository.importWorkspace(userId, data);
    return { message: 'Importação concluída com sucesso.', ...summary };
  }

  async resetWorkspace(userId: string) {
    await this.settingsRepository.resetWorkspace(userId);
    return { message: 'Espaço de trabalho limpo. Páginas, metas, anotações e FSL foram removidos.' };
  }

  async deleteAccount(userId: string, password: string) {
    const user = await this.requireUser(userId);
    if (!(await bcrypt.compare(password, user.passwordHash))) throw new HttpError(400, 'A senha está incorreta.');
    await this.settingsRepository.deleteAccount(userId);
    return { message: 'Conta excluída com sucesso.' };
  }
}
