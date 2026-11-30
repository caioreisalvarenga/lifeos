import { Router } from 'express';
import {
  deleteAccount,
  exportData,
  getSettings,
  importData,
  resetWorkspace,
  updateNotifications,
  updatePassword,
  updatePreferences,
  updateProfile,
} from '../controllers/settingsController';

const router = Router();

router.get('/', getSettings);
router.patch('/profile', updateProfile);
router.post('/password', updatePassword);
router.patch('/preferences', updatePreferences);
router.patch('/notifications', updateNotifications);
router.get('/export', exportData);
router.post('/import', importData);
router.post('/reset', resetWorkspace);
router.delete('/account', deleteAccount);

export default router;
