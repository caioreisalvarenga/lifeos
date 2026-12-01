import { Router } from 'express';
import { requireAuth } from '../middlewares/auth';
import { authController } from '../container';

const router = Router();

router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/me', requireAuth, authController.me);

export default router;
