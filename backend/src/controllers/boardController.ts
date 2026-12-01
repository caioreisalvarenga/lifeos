import type { Request, Response } from 'express';
import { requireUserId } from '../middlewares/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { createBoardSchema, createCardSchema, createListSchema, updateBoardSchema, updateCardSchema, updateListSchema } from '../validators/boardValidator';
import type { IBoardService } from '../services/BoardService';

export class BoardController {
  constructor(private readonly boardService: IBoardService) {}

  listBoards = asyncHandler(async (req: Request, res: Response) => { res.json(await this.boardService.list(requireUserId(req))); });
  getBoard = asyncHandler(async (req: Request, res: Response) => { res.json(await this.boardService.getById(requireUserId(req), req.params.id)); });
  createBoard = asyncHandler(async (req: Request, res: Response) => { res.status(201).json(await this.boardService.create(requireUserId(req), createBoardSchema.parse(req.body))); });
  updateBoard = asyncHandler(async (req: Request, res: Response) => { res.json(await this.boardService.update(requireUserId(req), req.params.id, updateBoardSchema.parse(req.body))); });
  deleteBoard = asyncHandler(async (req: Request, res: Response) => { await this.boardService.delete(requireUserId(req), req.params.id); res.status(204).send(); });

  createList = asyncHandler(async (req: Request, res: Response) => { const data = createListSchema.parse(req.body); res.status(201).json(await this.boardService.createList(requireUserId(req), req.params.boardId, data.title)); });
  updateList = asyncHandler(async (req: Request, res: Response) => { res.json(await this.boardService.updateList(requireUserId(req), req.params.boardId, req.params.listId, updateListSchema.parse(req.body))); });
  deleteList = asyncHandler(async (req: Request, res: Response) => { await this.boardService.deleteList(requireUserId(req), req.params.boardId, req.params.listId); res.status(204).send(); });

  createCard = asyncHandler(async (req: Request, res: Response) => { res.status(201).json(await this.boardService.createCard(requireUserId(req), req.params.boardId, createCardSchema.parse(req.body))); });
  updateCard = asyncHandler(async (req: Request, res: Response) => { res.json(await this.boardService.updateCard(requireUserId(req), req.params.boardId, req.params.cardId, updateCardSchema.parse(req.body))); });
  deleteCard = asyncHandler(async (req: Request, res: Response) => { await this.boardService.deleteCard(requireUserId(req), req.params.boardId, req.params.cardId); res.status(204).send(); });
}
