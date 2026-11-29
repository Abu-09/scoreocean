import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/error-handler';
import { h } from '../utils/route-handler';

export const tournamentRouter = Router();

const createSchema = z.object({
  name: z.string().min(2).max(200),
  description: z.string().optional(),
  sport: z.string(),
  format: z.enum(['LEAGUE', 'KNOCKOUT', 'GROUP_KNOCKOUT']).default('LEAGUE'),
  venue: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  registrationDeadline: z.string().optional(),
  maxTeams: z.number().int().optional(),
  registrationFee: z.number().default(0),
  prizePool: z.number().default(0),
  currencyUnit: z.string().default('₹'),
  rules: z.string().optional(),
});

// GET /api/tournaments
tournamentRouter.get('/', authenticate, h(async (req, res, next) => {
  try {
    const { sport, status, page = '1', limit = '20' } = req.query as Record<string, string>;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const where: any = {};
    if (sport) where.sport = sport;
    if (status) where.status = status;

    const [tournaments, total] = await Promise.all([
      prisma.tournament.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: { _count: { select: { teams: true, auctions: true, matches: true } } },
      }),
      prisma.tournament.count({ where }),
    ]);

    res.json({ success: true, data: { tournaments, total, page: parseInt(page), limit: parseInt(limit) } });
  } catch (err) {
    next(err);
  }
}));

// POST /api/tournaments — ORGANIZATION + SUPER_ADMIN only
tournamentRouter.post('/', authenticate, requireRole('ORGANIZATION', 'SUPER_ADMIN'), h(async (req, res, next) => {
  try {
    const body = createSchema.parse(req.body);
    const tournament = await prisma.tournament.create({
      data: {
        ...body,
        startDate: body.startDate ? new Date(body.startDate) : undefined,
        endDate: body.endDate ? new Date(body.endDate) : undefined,
        registrationDeadline: body.registrationDeadline ? new Date(body.registrationDeadline) : undefined,
        createdById: req.user!.id,
      },
    });
    res.status(201).json({ success: true, data: tournament });
  } catch (err) {
    next(err);
  }
}));

// GET /api/tournaments/:id
tournamentRouter.get('/:id', authenticate, h(async (req, res, next) => {
  try {
    const { id } = req.params as Record<string, string>;
    const tournament = await prisma.tournament.findUnique({
      where: { id },
      include: {
        auctions: { select: { id: true, name: true, mode: true, status: true, publicCode: true } },
        teams: true,
        _count: { select: { matches: true } },
      },
    });
    if (!tournament) throw new AppError(404, 'Tournament not found', 'NOT_FOUND');
    res.json({ success: true, data: tournament });
  } catch (err) {
    next(err);
  }
}));

// PATCH /api/tournaments/:id — ORGANIZATION + SUPER_ADMIN only
tournamentRouter.patch('/:id', authenticate, requireRole('ORGANIZATION', 'SUPER_ADMIN'), h(async (req, res, next) => {
  try {
    const { id } = req.params as Record<string, string>;
    const body = createSchema.partial().parse(req.body);
    const tournament = await prisma.tournament.update({
      where: { id },
      data: {
        ...body,
        startDate: body.startDate ? new Date(body.startDate) : undefined,
        endDate: body.endDate ? new Date(body.endDate) : undefined,
      },
    });
    res.json({ success: true, data: tournament });
  } catch (err) {
    next(err);
  }
}));

// DELETE /api/tournaments/:id — ORGANIZATION + SUPER_ADMIN only
tournamentRouter.delete('/:id', authenticate, requireRole('ORGANIZATION', 'SUPER_ADMIN'), h(async (req, res, next) => {
  try {
    const { id } = req.params as Record<string, string>;
    await prisma.tournament.delete({ where: { id } });
    res.json({ success: true, message: 'Tournament deleted' });
  } catch (err) {
    next(err);
  }
}));
