import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { HttpError } from './httpError';

export function signToken(userId: string): string {
  return jwt.sign({}, env.jwtSecret, {
    subject: userId,
    expiresIn: '7d',
  });
}

export function verifyToken(token: string): string {
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    if (typeof payload === 'string' || !payload.sub) {
      throw new Error('Token sem subject');
    }
    return payload.sub;
  } catch {
    throw new HttpError(401, 'Invalid or expired session. Please sign in again.');
  }
}
