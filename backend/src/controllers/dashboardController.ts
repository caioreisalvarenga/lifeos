import type { Request, Response } from 'express';
import { requireUserId } from '../middlewares/auth';
import { asyncHandler } from '../utils/asyncHandler';
import type { IDashboardService } from '../services/DashboardService';

export class DashboardController {
  constructor(private readonly dashboardService: IDashboardService) {}

  get = asyncHandler(async (req: Request, res: Response) => {
    const userId = requireUserId(req);
    res.json(await this.dashboardService.getDashboard(userId));
  });
}
