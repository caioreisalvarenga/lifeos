import type { RequestHandler } from 'express';
import { verifyToken } from '../utils/jwt';
import { HttpError } from '../utils/httpError';

export const requireAuth: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;

  if (!header?.startsWith('Bearer ')) {
    throw new HttpError(401, 'Você precisa estar autenticado.');
  }

  const token = header.slice('Bearer '.length).trim();
  req.userId = verifyToken(token);
  next();
};

export function requireUserId(req: import('express').Request): string {
  if (!req.userId) {
    throw new HttpError(401, 'Você precisa estar autenticado.');
  }
  return req.userId;
}
