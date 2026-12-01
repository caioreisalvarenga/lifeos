import type { Request, Response } from 'express';
import { requireUserId } from '../middlewares/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { loginSchema, registerSchema } from '../validators/authValidator';
import type { IAuthService } from '../services/AuthService';

export class AuthController {
  constructor(private readonly authService: IAuthService) {}

  register = asyncHandler(async (req: Request, res: Response) => {
    const data = registerSchema.parse(req.body);
    res.status(201).json(await this.authService.register(data));
  });

  login = asyncHandler(async (req: Request, res: Response) => {
    const data = loginSchema.parse(req.body);
    res.json(await this.authService.login(data));
  });

  me = asyncHandler(async (req: Request, res: Response) => {
    const userId = requireUserId(req);
    res.json(await this.authService.me(userId));
  });
}
