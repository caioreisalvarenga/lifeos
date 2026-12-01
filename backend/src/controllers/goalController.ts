import type { Request, Response } from 'express';
import { requireUserId } from '../middlewares/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { createGoalSchema, updateGoalSchema } from '../validators/goalValidator';
import type { IGoalService } from '../services/GoalService';

export class GoalController {
  constructor(private readonly goalService: IGoalService) {}

  get = asyncHandler(async (req: Request, res: Response) => {
    const userId = requireUserId(req);
    res.json(await this.goalService.getById(userId, req.params.id));
  });

  list = asyncHandler(async (req: Request, res: Response) => {
    const userId = requireUserId(req);
    const { pageId, status } = req.query;
    res.json(
      await this.goalService.list(userId, {
        pageId: typeof pageId === 'string' ? pageId : undefined,
        status: typeof status === 'string' ? status : undefined,
      }),
    );
  });

  create = asyncHandler(async (req: Request, res: Response) => {
    const userId = requireUserId(req);
    const data = createGoalSchema.parse(req.body);
    res.status(201).json(await this.goalService.create(userId, data));
  });

  update = asyncHandler(async (req: Request, res: Response) => {
    const userId = requireUserId(req);
    const data = updateGoalSchema.parse(req.body);
    res.json(await this.goalService.update(userId, req.params.id, data));
  });

  delete = asyncHandler(async (req: Request, res: Response) => {
    const userId = requireUserId(req);
    await this.goalService.delete(userId, req.params.id);
    res.status(204).send();
  });
}
