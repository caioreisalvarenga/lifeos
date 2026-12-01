import type { Request, Response } from 'express';
import { requireUserId } from '../middlewares/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { createNoteSchema, updateNoteSchema } from '../validators/noteValidator';
import type { INoteService } from '../services/NoteService';

export class NoteController {
  constructor(private readonly noteService: INoteService) {}

  list = asyncHandler(async (req: Request, res: Response) => {
    const userId = requireUserId(req);
    const { pageId, standalone } = req.query;
    res.json(await this.noteService.list(userId, {
      pageId: typeof pageId === 'string' && pageId ? pageId : undefined,
      standalone: standalone === 'true',
    }));
  });

  get = asyncHandler(async (req: Request, res: Response) => {
    const userId = requireUserId(req);
    res.json(await this.noteService.getById(userId, req.params.id));
  });

  create = asyncHandler(async (req: Request, res: Response) => {
    const userId = requireUserId(req);
    const data = createNoteSchema.parse(req.body ?? {});
    res.status(201).json(await this.noteService.create(userId, data));
  });

  update = asyncHandler(async (req: Request, res: Response) => {
    const userId = requireUserId(req);
    const data = updateNoteSchema.parse(req.body);
    res.json(await this.noteService.update(userId, req.params.id, data));
  });

  delete = asyncHandler(async (req: Request, res: Response) => {
    const userId = requireUserId(req);
    await this.noteService.delete(userId, req.params.id);
    res.status(204).send();
  });
}
