import { Router } from 'express';
import { fslController } from '../container';

const router = Router();

router.get('/', fslController.list);
router.post('/', fslController.create);
router.get('/:id', fslController.get);
router.put('/:id', fslController.update);
router.delete('/:id', fslController.delete);

export default router;
