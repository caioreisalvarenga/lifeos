import type { Request, Response } from 'express';
import { requireUserId } from '../middlewares/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { createPageSchema, updatePageSchema } from '../validators/pageValidator';
import type { IPageService } from '../services/PageService';

export class PageController {
  constructor(private readonly pageService: IPageService) {}

  list = asyncHandler(async (req: Request, res: Response) => {
    const userId = requireUserId(req);
    const pages = await this.pageService.list(userId);
    res.json(pages);
  });

  get = asyncHandler(async (req: Request, res: Response) => {
    const userId = requireUserId(req);
    const page = await this.pageService.getById(userId, req.params.id);
    res.json(page);
  });

  create = asyncHandler(async (req: Request, res: Response) => {
    const userId = requireUserId(req);
    const data = createPageSchema.parse(req.body ?? {});
    const page = await this.pageService.create(userId, data);
    res.status(201).json(page);
  });

  update = asyncHandler(async (req: Request, res: Response) => {
    const userId = requireUserId(req);
    const data = updatePageSchema.parse(req.body);
    const page = await this.pageService.update(userId, req.params.id, data);
    res.json(page);
  });

  delete = asyncHandler(async (req: Request, res: Response) => {
    const userId = requireUserId(req);
    await this.pageService.delete(userId, req.params.id);
    res.status(204).send();
  });
}
