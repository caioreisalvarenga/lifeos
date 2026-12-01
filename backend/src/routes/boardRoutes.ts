import { Router } from 'express';
import { boardController } from '../container';

const router = Router();

router.get('/', boardController.listBoards);
router.post('/', boardController.createBoard);
router.get('/:id', boardController.getBoard);
router.put('/:id', boardController.updateBoard);
router.delete('/:id', boardController.deleteBoard);

router.post('/:boardId/lists', boardController.createList);
router.put('/:boardId/lists/:listId', boardController.updateList);
router.delete('/:boardId/lists/:listId', boardController.deleteList);

router.post('/:boardId/cards', boardController.createCard);
router.put('/:boardId/cards/:cardId', boardController.updateCard);
router.delete('/:boardId/cards/:cardId', boardController.deleteCard);

export default router;
