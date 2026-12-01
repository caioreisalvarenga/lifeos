import type { Request, Response } from 'express';
import { requireUserId } from '../middlewares/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { createFslSchema, updateFslSchema } from '../validators/fslValidator';
import type { IFslService } from '../services/FslService';

export class FslController {
  constructor(private readonly fslService: IFslService) {}

  list = asyncHandler(async (req: Request, res: Response) => {
    const userId = requireUserId(req);
    const { type, status, goalId, noteId, standalone } = req.query;
    res.json(await this.fslService.list(userId, {
      type: typeof type === 'string' ? type : undefined,
      status: typeof status === 'string' ? status : undefined,
      goalId: typeof goalId === 'string' ? goalId : undefined,
      noteId: typeof noteId === 'string' ? noteId : undefined,
      standalone: standalone === 'true',
    }));
  });

  get = asyncHandler(async (req: Request, res: Response) => {
    const userId = requireUserId(req);
    res.json(await this.fslService.getById(userId, req.params.id));
  });

  create = asyncHandler(async (req: Request, res: Response) => {
    const userId = requireUserId(req);
    res.status(201).json(await this.fslService.create(userId, createFslSchema.parse(req.body ?? {})));
  });

  update = asyncHandler(async (req: Request, res: Response) => {
    const userId = requireUserId(req);
    res.json(await this.fslService.update(userId, req.params.id, updateFslSchema.parse(req.body)));
  });

  delete = asyncHandler(async (req: Request, res: Response) => {
    const userId = requireUserId(req);
    await this.fslService.delete(userId, req.params.id);
    res.status(204).send();
  });
}
