import { Router } from 'express';
import { noteController } from '../container';

const router = Router();

router.get('/', noteController.list);
router.post('/', noteController.create);
router.get('/:id', noteController.get);
router.put('/:id', noteController.update);
router.delete('/:id', noteController.delete);

export default router;
