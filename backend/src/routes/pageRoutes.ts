import { Router } from 'express';
import {
  createPage,
  deletePage,
  getPage,
  listPages,
  updatePage,
} from '../controllers/pageController';

const router = Router();

router.get('/', listPages);
router.post('/', createPage);
router.get('/:id', getPage);
router.put('/:id', updatePage);
router.delete('/:id', deletePage);

export default router;
