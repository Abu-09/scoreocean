import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/error-handler';
import { generatePublicCode } from '../utils/code-generator';
import { DEFAULT_AUCTION_SETTINGS } from '@scoreocean/shared';
import { io } from '../index';
import { SOCKET_EVENTS } from '@scoreocean/shared';

export const auctionRouter = Router();

const settingsSchema = z.object({
  purseTotal: z.number().positive(),
  currencyUnit: z.string(),
  currencyLabel: z.string(),
  baseBid: z.number().nonnegative(),
  bidIncrement: z.number().positive(),
  minPlayersPerTeam: z.number().int().positive(),
  maxPlayersPerTeam: z.number().int().positive(),
  bidTimerSeconds: z.number().int().min(5).max(120),
  unsoldRounds: z.number().int().min(0).max(5),
  playerSelectionMethod: z.enum(['MANUAL', 'RANDOM', 'SEQUENTIAL']),
  bidMode: z.enum(['REALTIME', 'TIMED_AUTO', 'BOTH']),
  autoAdvance: z.boolean(),
  allowRTIOverride: z.boolean(),
});

const createSchema = z.object({
  tournamentId: z.string(),
  name: z.string().min(2),
  description: z.string().optional(),
  sport: z.string(),
  mode: z.enum(['TRIAL', 'LIVE']).default('TRIAL'),
  settings: settingsSchema.optional(),
  startTime: z.string().optional(),
});

// GET /api/auctions
auctionRouter.get('/', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { tournamentId, status, mode } = req.query as Record<string, string>;
    const where: any = {};
    if (tournamentId) where.tournamentId = tournamentId;
    if (status) where.status = status;
    if (mode) where.mode = mode;

    const auctions = await prisma.auction.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { players: true, teams: true, bids: true } },
        tournament: { select: { name: true, sport: true } },
      },
    });
    res.json({ success: true, data: auctions });
  } catch (err) {
    next(err);
  }
});

// POST /api/auctions — ORGANIZATION + AUCTIONEER + SUPER_ADMIN
auctionRouter.post('/', authenticate, requireRole('ORGANIZATION', 'AUCTIONEER', 'SUPER_ADMIN'), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const body = createSchema.parse(req.body);
    const publicCode = generatePublicCode(body.name.slice(0, 4));

    const auction = await prisma.auction.create({
      data: {
        tournamentId: body.tournamentId,
        name: body.name,
        description: body.description,
        sport: body.sport,
        mode: body.mode,
        publicCode,
        settings: (body.settings ?? DEFAULT_AUCTION_SETTINGS) as any,
        startTime: body.startTime ? new Date(body.startTime) : undefined,
        createdById: req.user!.id,
      },
    });

    // Create default player categories
    await prisma.playerCategory.createMany({
      data: [
        { auctionId: auction.id, name: 'Platinum', color: '#E5E4E2', baseBid: 500000, bidIncrement: 50000, sortOrder: 1 },
        { auctionId: auction.id, name: 'Gold', color: '#FFD700', baseBid: 200000, bidIncrement: 20000, sortOrder: 2 },
        { auctionId: auction.id, name: 'Silver', color: '#C0C0C0', baseBid: 100000, bidIncrement: 10000, sortOrder: 3 },
        { auctionId: auction.id, name: 'Bronze', color: '#CD7F32', baseBid: 50000, bidIncrement: 5000, sortOrder: 4 },
      ],
    });

    res.status(201).json({ success: true, data: auction });
  } catch (err) {
    next(err);
  }
});

// GET /api/auctions/:id
auctionRouter.get('/:id', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const auction = await prisma.auction.findUnique({
      where: { id: req.params.id },
      include: {
        categories: { orderBy: { sortOrder: 'asc' } },
        teams: true,
        players: { include: { category: true }, orderBy: { createdAt: 'asc' } },
        tournament: true,
        _count: { select: { bids: true, soldRecords: true, players: true, teams: true } },
      },
    });
    if (!auction) throw new AppError(404, 'Auction not found', 'NOT_FOUND');
    res.json({ success: true, data: auction });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/auctions/:id/settings — ORGANIZATION + AUCTIONEER + SUPER_ADMIN
auctionRouter.patch('/:id/settings', authenticate, requireRole('ORGANIZATION', 'AUCTIONEER', 'SUPER_ADMIN'), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const settings = settingsSchema.parse(req.body);
    const auction = await prisma.auction.update({
      where: { id: req.params.id },
      data: { settings: settings as any },
    });

    // Broadcast settings change to all clients in the auction room
    io.to(`auction:${req.params.id}`).emit(SOCKET_EVENTS.SETTINGS_UPDATED, { settings });

    // Log the settings change
    await prisma.auctionLog.create({
      data: {
        auctionId: req.params.id,
        userId: req.user!.id,
        eventType: 'SETTINGS_UPDATED',
        payload: settings as any,
      },
    });

    res.json({ success: true, data: auction.settings });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/auctions/:id/mode — ORGANIZATION + AUCTIONEER + SUPER_ADMIN
auctionRouter.patch('/:id/mode', authenticate, requireRole('ORGANIZATION', 'AUCTIONEER', 'SUPER_ADMIN'), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { mode } = z.object({ mode: z.enum(['TRIAL', 'LIVE']) }).parse(req.body);
    const auction = await prisma.auction.update({
      where: { id: req.params.id },
      data: { mode },
    });
    res.json({ success: true, data: { mode: auction.mode } });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/auctions/:id/status — ORGANIZATION + AUCTIONEER + SUPER_ADMIN
auctionRouter.patch('/:id/status', authenticate, requireRole('ORGANIZATION', 'AUCTIONEER', 'SUPER_ADMIN'), async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { status } = z.object({
      status: z.enum(['DRAFT', 'SCHEDULED', 'ACTIVE', 'PAUSED', 'COMPLETED', 'CANCELLED']),
    }).parse(req.body);

    const auction = await prisma.auction.update({
      where: { id: req.params.id },
      data: {
        status,
        ...(status === 'ACTIVE' ? { startTime: new Date() } : {}),
        ...(status === 'COMPLETED' ? { endTime: new Date() } : {}),
      },
    });

    // Broadcast to room
    if (status === 'ACTIVE') io.to(`auction:${req.params.id}`).emit(SOCKET_EVENTS.AUCTION_STARTED, {});
    if (status === 'PAUSED') io.to(`auction:${req.params.id}`).emit(SOCKET_EVENTS.AUCTION_PAUSED, {});
    if (status === 'COMPLETED') io.to(`auction:${req.params.id}`).emit(SOCKET_EVENTS.AUCTION_ENDED, {});

    res.json({ success: true, data: { status: auction.status } });
  } catch (err) {
    next(err);
  }
});

// GET /api/auctions/:id/summary
auctionRouter.get('/:id/summary', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const [auction, soldCount, unsoldCount, totalBids, teams] = await Promise.all([
      prisma.auction.findUnique({ where: { id: req.params.id }, include: { categories: true } }),
      prisma.auctionPlayer.count({ where: { auctionId: req.params.id, status: 'SOLD' } }),
      prisma.auctionPlayer.count({ where: { auctionId: req.params.id, status: 'UNSOLD' } }),
      prisma.bid.count({ where: { auctionId: req.params.id } }),
      prisma.team.findMany({
        where: { auctionId: req.params.id },
        include: { soldPlayers: { include: { player: { include: { category: true } } } } },
      }),
    ]);

    const soldRecords = await prisma.soldRecord.aggregate({
      where: { auctionId: req.params.id },
      _sum: { soldAmount: true },
      _avg: { soldAmount: true },
      _max: { soldAmount: true },
    });

    res.json({
      success: true,
      data: {
        auction,
        soldCount,
        unsoldCount,
        totalBids,
        totalSpent: soldRecords._sum.soldAmount ?? 0,
        avgSoldPrice: soldRecords._avg.soldAmount ?? 0,
        highestSale: soldRecords._max.soldAmount ?? 0,
        teams,
      },
    });
  } catch (err) {
    next(err);
  }
});
