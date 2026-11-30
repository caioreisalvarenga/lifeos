import { Router } from 'express';
import {
  createFslItem,
  deleteFslItem,
  getFslItem,
  listFslItems,
  updateFslItem,
} from '../controllers/fslController';

const router = Router();

router.get('/', listFslItems);
router.post('/', createFslItem);
router.get('/:id', getFslItem);
router.put('/:id', updateFslItem);
router.delete('/:id', deleteFslItem);

export default router;
