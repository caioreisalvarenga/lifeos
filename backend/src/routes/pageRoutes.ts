import { Router } from 'express';
import { pageController } from '../container';

const router = Router();

router.get('/', pageController.list);
router.post('/', pageController.create);
router.get('/:id', pageController.get);
router.put('/:id', pageController.update);
router.delete('/:id', pageController.delete);

export default router;
