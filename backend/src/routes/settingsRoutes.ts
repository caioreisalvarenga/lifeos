import { Router } from 'express';
import { settingsController } from '../container';

const router = Router();

router.get('/', settingsController.getSettings);
router.patch('/profile', settingsController.updateProfile);
router.post('/password', settingsController.updatePassword);
router.patch('/preferences', settingsController.updatePreferences);
router.patch('/notifications', settingsController.updateNotifications);
router.get('/export', settingsController.exportData);
router.post('/import', settingsController.importData);
router.post('/reset', settingsController.resetWorkspace);
router.delete('/account', settingsController.deleteAccount);

export default router;
