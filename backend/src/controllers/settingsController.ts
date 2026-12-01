import type { Request, Response } from 'express';
import { requireUserId } from '../middlewares/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { deleteAccountSchema, importDataSchema, notificationsSchema, passwordSchema, preferencesSchema, profileSchema } from '../validators/settingsValidator';
import type { ISettingsService } from '../services/SettingsService';

export class SettingsController {
  constructor(private readonly settingsService: ISettingsService) {}

  getSettings = asyncHandler(async (req: Request, res: Response) => { res.json(await this.settingsService.getSettings(requireUserId(req))); });
  updateProfile = asyncHandler(async (req: Request, res: Response) => { res.json(await this.settingsService.updateProfile(requireUserId(req), profileSchema.parse(req.body))); });
  updatePassword = asyncHandler(async (req: Request, res: Response) => { res.json(await this.settingsService.updatePassword(requireUserId(req), passwordSchema.parse(req.body))); });
  updatePreferences = asyncHandler(async (req: Request, res: Response) => { res.json(await this.settingsService.updatePreferences(requireUserId(req), preferencesSchema.parse(req.body))); });
  updateNotifications = asyncHandler(async (req: Request, res: Response) => { res.json(await this.settingsService.updateNotifications(requireUserId(req), notificationsSchema.parse(req.body))); });
  exportData = asyncHandler(async (req: Request, res: Response) => {
    const payload = await this.settingsService.exportData(requireUserId(req));
    const stamp = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="lifeos-export-${stamp}.json"`);
    res.send(JSON.stringify(payload, null, 2));
  });
  importData = asyncHandler(async (req: Request, res: Response) => { res.status(201).json(await this.settingsService.importData(requireUserId(req), importDataSchema.parse(req.body))); });
  resetWorkspace = asyncHandler(async (req: Request, res: Response) => { res.json(await this.settingsService.resetWorkspace(requireUserId(req))); });
  deleteAccount = asyncHandler(async (req: Request, res: Response) => { const { password } = deleteAccountSchema.parse(req.body); res.json(await this.settingsService.deleteAccount(requireUserId(req), password)); });
}
