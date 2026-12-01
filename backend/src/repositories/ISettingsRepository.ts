import type { User } from '@prisma/client';

export interface ISettingsRepository {
  findUser(userId: string): Promise<User | null>;
  findEmailInUse(email: string, userId: string): Promise<boolean>;
  updateUser(userId: string, data: any): Promise<User>;
  exportWorkspace(userId: string): Promise<{ pages: any[]; goals: any[]; notes: any[]; fslItems: any[] }>;
  importWorkspace(userId: string, data: any): Promise<any>;
  resetWorkspace(userId: string): Promise<void>;
  deleteAccount(userId: string): Promise<void>;
}
