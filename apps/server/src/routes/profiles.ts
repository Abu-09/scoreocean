import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/error-handler';

export const profileRouter = Router();

// ─── Player Profile ───────────────────────────────────────────────────────────

const playerProfileSchema = z.object({
  primarySport: z.string(),
  position: z.string().optional(),
  playingStyle: z.string().optional(),
  bio: z.string().max(1000).optional(),
  age: z.number().int().min(5).max(80).optional(),
  gender: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  country: z.string().default('India'),
  isOverseas: z.boolean().default(false),
  jerseyNumber: z.number().int().optional(),
  stats: z.record(z.union([z.string(), z.number()])).optional(),
});

// GET /api/profiles/player/:userId
profileRouter.get('/player/:userId', async (req, res: Response, next: NextFunction) => {
  try {
    const profile = await prisma.playerProfile.findUnique({
      where: { userId: req.params.userId },
      include: { user: { select: { id: true, name: true, email: true, avatar: true, createdAt: true } } },
    });
    if (!profile) throw new AppError(404, 'Player profile not found', 'NOT_FOUND');
    res.json({ success: true, data: profile });
  } catch (err) { next(err); }
});

// PUT /api/profiles/player — create or update own profile
profileRouter.put('/player', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const body = playerProfileSchema.parse(req.body);
    const profile = await prisma.playerProfile.upsert({
      where: { userId: req.user!.id },
      update: { ...body, stats: body.stats as any },
      create: { userId: req.user!.id, ...body, stats: body.stats as any },
    });
    res.json({ success: true, data: profile });
  } catch (err) { next(err); }
});

// ─── Organization Profile ─────────────────────────────────────────────────────

const orgProfileSchema = z.object({
  orgType: z.string().optional(),
  website: z.string().url().optional().or(z.literal('')),
  city: z.string().optional(),
  state: z.string().optional(),
  country: z.string().default('India'),
});

profileRouter.put('/organization', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const body = orgProfileSchema.parse(req.body);
    const profile = await prisma.organizationProfile.upsert({
      where: { userId: req.user!.id },
      update: body,
      create: { userId: req.user!.id, ...body },
    });
    res.json({ success: true, data: profile });
  } catch (err) { next(err); }
});

// ─── Notifications (in-app) ───────────────────────────────────────────────────

// GET /api/profiles/notifications
profileRouter.get('/notifications', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    // Surface recent auction events as notifications for the user
    const logs = await prisma.auctionLog.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: { auction: { select: { name: true, publicCode: true } } },
    });

    const notifications = logs.map(l => ({
      id: l.id,
      type: l.eventType,
      message: formatNotification(l.eventType, l.payload as any, l.auction?.name),
      auctionName: l.auction?.name,
      createdAt: l.createdAt,
      read: false,
    }));

    res.json({ success: true, data: notifications });
  } catch (err) { next(err); }
});

function formatNotification(type: string, payload: any, auctionName?: string): string {
  const a = auctionName ?? 'auction';
  switch (type) {
    case 'PLAYER_SOLD': return `Player sold for ${payload?.amount?.toLocaleString()} in ${a}`;
    case 'SETTINGS_UPDATED': return `Settings updated in ${a}`;
    default: return `${type.replace(/_/g, ' ')} in ${a}`;
  }
}

// ─── Search players (Scout mode) ──────────────────────────────────────────────

// GET /api/profiles/players/search?sport=&city=&role=&minAge=&maxAge=
profileRouter.get('/players/search', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { sport, city, role, minAge, maxAge, q } = req.query as Record<string, string>;

    const where: any = {};
    if (sport) where.primarySport = sport;
    if (city) where.city = { contains: city };
    if (role) where.position = { contains: role };
    if (minAge || maxAge) {
      where.age = {};
      if (minAge) where.age.gte = parseInt(minAge);
      if (maxAge) where.age.lte = parseInt(maxAge);
    }

    const profiles = await prisma.playerProfile.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, avatar: true } },
      },
      take: 50,
      orderBy: { sorRating: 'desc' },
    });

    // Filter by user name if q provided
    const filtered = q
      ? profiles.filter(p => p.user.name.toLowerCase().includes(q.toLowerCase()))
      : profiles;

    res.json({ success: true, data: filtered });
  } catch (err) { next(err); }
});
