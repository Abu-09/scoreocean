import { Request, Response, NextFunction, RequestHandler } from 'express';
import { AuthRequest } from '../middleware/auth';

/**
 * Wraps an AuthRequest handler as a plain RequestHandler so Express 5
 * router overloads don't complain about the user property type mismatch.
 */
export function h(
  fn: (req: AuthRequest, res: Response, next: NextFunction) => void | Promise<void>,
): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    return fn(req as AuthRequest, res, next);
  };
}

/**
 * Cast query param to string safely.
 */
export function qs(val: string | string[] | undefined): string {
  if (Array.isArray(val)) return val[0] ?? '';
  return val ?? '';
}
