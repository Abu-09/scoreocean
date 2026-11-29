import { Request, Response, NextFunction } from 'express';

export class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public code?: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

// Human-readable field names for Prisma unique constraint errors
const PRISMA_FIELD_LABELS: Record<string, string> = {
  email:      'Email address',
  phone:      'Phone number',
  googleId:   'Google account',
  facebookId: 'Facebook account',
  publicCode: 'Public code',
};

function prismaUniqueField(err: any): string {
  try {
    // Prisma puts the violated fields in err.meta.target (array or string)
    const target: string | string[] = err.meta?.target ?? [];
    const fields = Array.isArray(target) ? target : [target];
    const label = fields
      .map((f: string) => PRISMA_FIELD_LABELS[f] ?? f)
      .join(', ');
    return label ? `${label} is already in use.` : 'A record with that value already exists.';
  } catch {
    return 'A record with that value already exists.';
  }
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  // Known application error
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      error: { code: err.code ?? 'APP_ERROR', message: err.message },
    });
  }

  // Zod validation error
  if ((err as any)?.name === 'ZodError') {
    const issues = (err as any).errors ?? [];
    const message = issues.map((i: any) => `${i.path.join('.')}: ${i.message}`).join('; ');
    return res.status(422).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: message || 'Validation failed' },
    });
  }

  // Prisma unique constraint violation (P2002)
  if ((err as any)?.code === 'P2002') {
    return res.status(409).json({
      success: false,
      error: { code: 'DUPLICATE', message: prismaUniqueField(err) },
    });
  }

  // Prisma record not found (P2025)
  if ((err as any)?.code === 'P2025') {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Record not found.' },
    });
  }

  // Safe log — avoids the Node.js inspect crash on circular Prisma error objects
  try {
    console.error('Unhandled error:', (err as any)?.message ?? String(err));
    if ((err as any)?.stack) console.error((err as any).stack);
  } catch {
    console.error('Unhandled error (unstringifiable)');
  }

  return res.status(500).json({
    success: false,
    error: { code: 'INTERNAL_ERROR', message: 'Internal server error' },
  });
}
