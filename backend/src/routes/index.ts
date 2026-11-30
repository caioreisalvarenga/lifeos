import { Router } from 'express';
import { requireAuth } from '../middlewares/auth';
import authRoutes from './authRoutes';
import pageRoutes from './pageRoutes';
import goalRoutes from './goalRoutes';
import noteRoutes from './noteRoutes';
import boardRoutes from './boardRoutes';
import fslRoutes from './fslRoutes';
import settingsRoutes from './settingsRoutes';
import { getDashboard } from '../controllers/dashboardController';

const router = Router();

router.use('/auth', authRoutes);
router.use('/pages', requireAuth, pageRoutes);
router.use('/goals', requireAuth, goalRoutes);
router.use('/notes', requireAuth, noteRoutes);
router.use('/boards', requireAuth, boardRoutes);
router.use('/fsl', requireAuth, fslRoutes);
router.use('/settings', requireAuth, settingsRoutes);
router.get('/dashboard', requireAuth, getDashboard);

export default router;
