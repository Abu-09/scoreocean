import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/error-handler';

export const teamRouter = Router();

const teamSchema = z.object({
  auctionId: z.string().optional(),
  tournamentId: z.string(),
  name: z.string().min(2).max(100),
  shortName: z.string().max(5).optional(),
  logo: z.string().url().optional(),
  color: z.string().optional(),
  ownerId: z.string().optional(),
  purseTotal: z.number().nonnegative().default(0),
});

// GET /api/teams
teamRouter.get('/', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { auctionId, tournamentId } = req.query as Record<string, string>;
    const where: any = {};
    if (auctionId) where.auctionId = auctionId;
    if (tournamentId) where.tournamentId = tournamentId;

    const teams = await prisma.team.findMany({
      where,
      include: {
        soldPlayers: {
          include: { player: { include: { category: true } } },
        },
        owner: { select: { id: true, name: true, email: true } },
      },
      orderBy: { name: 'asc' },
    });

    res.json({ success: true, data: teams });
  } catch (err) {
    next(err);
  }
});

// POST /api/teams — ORGANIZATION + TEAM_OWNER + SUPER_ADMIN
teamRouter.post('/', authenticate, requireRole('ORGANIZATION', 'TEAM_OWNER', 'SUPER_ADMIN'), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const body = teamSchema.parse(req.body);
    const team = await prisma.team.create({
      data: {
        ...body,
        purseRemaining: body.purseTotal,
      },
    });
    res.status(201).json({ success: true, data: team });
  } catch (err) {
    next(err);
  }
});

// GET /api/teams/:id
teamRouter.get('/:id', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const team = await prisma.team.findUnique({
      where: { id: req.params.id },
      include: {
        soldPlayers: {
          include: { player: { include: { category: true } } },
          orderBy: { soldAt: 'asc' },
        },
        bids: { orderBy: { createdAt: 'desc' }, take: 20 },
        owner: { select: { id: true, name: true, email: true, avatar: true } },
      },
    });
    if (!team) throw new AppError(404, 'Team not found', 'NOT_FOUND');
    res.json({ success: true, data: team });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/teams/:id — ORGANIZATION + TEAM_OWNER + SUPER_ADMIN
teamRouter.patch('/:id', authenticate, requireRole('ORGANIZATION', 'TEAM_OWNER', 'SUPER_ADMIN'), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const body = teamSchema.partial().parse(req.body);
    const team = await prisma.team.update({
      where: { id: req.params.id },
      data: body,
    });
    res.json({ success: true, data: team });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/teams/:id — ORGANIZATION + SUPER_ADMIN only (not TEAM_OWNER)
teamRouter.delete('/:id', authenticate, requireRole('ORGANIZATION', 'SUPER_ADMIN'), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    await prisma.team.delete({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Team deleted' });
  } catch (err) {
    next(err);
  }
});
