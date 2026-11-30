import { Router } from 'express';
import {
  createBoard,
  createCard,
  createList,
  deleteBoard,
  deleteCard,
  deleteList,
  getBoard,
  listBoards,
  updateBoard,
  updateCard,
  updateList,
} from '../controllers/boardController';

const router = Router();

router.get('/', listBoards);
router.post('/', createBoard);
router.get('/:id', getBoard);
router.put('/:id', updateBoard);
router.delete('/:id', deleteBoard);

router.post('/:boardId/lists', createList);
router.put('/:boardId/lists/:listId', updateList);
router.delete('/:boardId/lists/:listId', deleteList);

router.post('/:boardId/cards', createCard);
router.put('/:boardId/cards/:cardId', updateCard);
router.delete('/:boardId/cards/:cardId', deleteCard);

export default router;
