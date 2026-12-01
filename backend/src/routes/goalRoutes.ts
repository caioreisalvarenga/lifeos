import { Router } from 'express';
import { goalController } from '../container';

const router = Router();

router.get('/', goalController.list);
router.post('/', goalController.create);
router.get('/:id', goalController.get);
router.put('/:id', goalController.update);
router.delete('/:id', goalController.delete);

export default router;
