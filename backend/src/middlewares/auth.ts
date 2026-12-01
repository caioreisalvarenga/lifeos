import type { RequestHandler } from 'express';
import { verifyToken } from '../utils/jwt';
import { HttpError } from '../utils/httpError';

export const requireAuth: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;

  if (!header?.startsWith('Bearer ')) {
    throw new HttpError(401, 'You must be authenticated.');
  }

  const token = header.slice('Bearer '.length).trim();
  req.userId = verifyToken(token);
  next();
};

export function requireUserId(req: import('express').Request): string {
  if (!req.userId) {
    throw new HttpError(401, 'You must be authenticated.');
  }
  return req.userId;
}
