import type { Request, RequestHandler } from 'express';

/**
 * Envolve controllers assíncronos e encaminha rejeições para o error handler.
 */
export function asyncHandler(
  handler: (req: Request, res: import('express').Response, next: import('express').NextFunction) => Promise<unknown>,
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}
