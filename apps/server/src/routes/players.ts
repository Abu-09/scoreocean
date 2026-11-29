import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/error-handler';
import { h } from '../utils/route-handler';

export const playerRouter = Router();

const playerSchema = z.object({
  auctionId: z.string(),
  categoryId: z.string().optional(),
  name: z.string().min(2).max(100),
  sport: z.string(),
  role: z.string().optional(),
  country: z.string().optional(),
  isOverseas: z.boolean().default(false),
  baseBid: z.number().nonnegative().optional(),
  jerseyNumber: z.number().int().optional(),
  age: z.number().int().optional(),
  stats: z.record(z.union([z.string(), z.number()])).optional(),
  photo: z.string().url().optional(),
});

// GET /api/players?auctionId=&status=&categoryId=
playerRouter.get('/', authenticate, h(async (req, res, next) => {
  try {
    const { auctionId, status, categoryId, search } = req.query as Record<string, string>;
    const where: any = {};
    if (auctionId)   where.auctionId  = auctionId;
    if (status)      where.status     = status;
    if (categoryId)  where.categoryId = categoryId;
    if (search)      where.name       = { contains: search };

    const players = await prisma.auctionPlayer.findMany({
      where,
      include: { category: true, soldRecord: { include: { team: true } } },
      orderBy: [{ category: { sortOrder: 'asc' } }, { name: 'asc' }],
    });

    res.json({ success: true, data: players });
  } catch (err) {
    next(err);
  }
}));

// POST /api/players — ORGANIZATION + AUCTIONEER + SUPER_ADMIN can register players for auction
playerRouter.post('/', authenticate, requireRole('ORGANIZATION', 'AUCTIONEER', 'SUPER_ADMIN'), h(async (req, res, next) => {
  try {
    const body = playerSchema.parse(req.body);
    const player = await prisma.auctionPlayer.create({
      data: { ...body, stats: body.stats as any },
      include: { category: true },
    });
    res.status(201).json({ success: true, data: player });
  } catch (err) {
    next(err);
  }
}));

// POST /api/players/bulk — ORGANIZATION + AUCTIONEER + SUPER_ADMIN
playerRouter.post('/bulk', authenticate, requireRole('ORGANIZATION', 'AUCTIONEER', 'SUPER_ADMIN'), h(async (req, res, next) => {
  try {
    const { auctionId, players } = z.object({
      auctionId: z.string(),
      players: z.array(playerSchema.omit({ auctionId: true })),
    }).parse(req.body);

    const data = players.map((p) => ({ ...p, auctionId, stats: p.stats as any }));
    const result = await prisma.auctionPlayer.createMany({ data, skipDuplicates: true });

    res.status(201).json({ success: true, data: { created: result.count } });
  } catch (err) {
    next(err);
  }
}));

// GET /api/players/:id
playerRouter.get('/:id', authenticate, h(async (req, res, next) => {
  try {
    const { id } = req.params as Record<string, string>;
    const player = await prisma.auctionPlayer.findUnique({
      where: { id },
      include: {
        category: true,
        bids: { include: { team: true }, orderBy: { createdAt: 'desc' } },
        soldRecord: { include: { team: true } },
      },
    });
    if (!player) throw new AppError(404, 'Player not found', 'NOT_FOUND');
    res.json({ success: true, data: player });
  } catch (err) {
    next(err);
  }
}));

// PATCH /api/players/:id — ORGANIZATION + AUCTIONEER + SUPER_ADMIN
playerRouter.patch('/:id', authenticate, requireRole('ORGANIZATION', 'AUCTIONEER', 'SUPER_ADMIN'), h(async (req, res, next) => {
  try {
    const { id } = req.params as Record<string, string>;
    const body = playerSchema.partial().parse(req.body);
    const player = await prisma.auctionPlayer.update({
      where: { id },
      data: { ...body, stats: body.stats as any },
      include: { category: true },
    });
    res.json({ success: true, data: player });
  } catch (err) {
    next(err);
  }
}));

// DELETE /api/players/:id — ORGANIZATION + AUCTIONEER + SUPER_ADMIN
playerRouter.delete('/:id', authenticate, requireRole('ORGANIZATION', 'AUCTIONEER', 'SUPER_ADMIN'), h(async (req, res, next) => {
  try {
    const { id } = req.params as Record<string, string>;
    await prisma.auctionPlayer.delete({ where: { id } });
    res.json({ success: true, message: 'Player deleted' });
  } catch (err) {
    next(err);
  }
}));
