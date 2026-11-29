import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { h } from '../utils/route-handler';

export const queueRouter = Router();

// GET /api/queue?auctionId=
queueRouter.get('/', authenticate, h(async (req, res, next) => {
  try {
    const { auctionId } = req.query as Record<string, string>;
    const queue = await prisma.auctionQueue.findMany({
      where: { auctionId },
      orderBy: { position: 'asc' },
      include: { player: { include: { category: true } } },
    });
    res.json({ success: true, data: queue });
  } catch (err) {
    next(err);
  }
}));

// POST /api/queue/build — build queue from all AVAILABLE players
queueRouter.post('/build', authenticate, h(async (req, res, next) => {
  try {
    const { auctionId, method } = z.object({
      auctionId: z.string(),
      method: z.enum(['SEQUENTIAL', 'RANDOM']).default('SEQUENTIAL'),
    }).parse(req.body);

    // Clear existing queue
    await prisma.auctionQueue.deleteMany({ where: { auctionId } });

    // Get all AVAILABLE players, ordered by category sortOrder
    const players = await prisma.auctionPlayer.findMany({
      where: { auctionId, status: 'AVAILABLE' },
      include: { category: true },
      orderBy: [{ category: { sortOrder: 'asc' } }, { name: 'asc' }],
    });

    if (method === 'RANDOM') {
      // Fisher-Yates shuffle
      for (let i = players.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [players[i], players[j]] = [players[j], players[i]];
      }
    }

    const queueData = players.map((p, idx) => ({
      auctionId,
      playerId: p.id,
      position: idx + 1,
      selectionMethod: method,
      round: 1,
      completed: false,
    }));

    await prisma.auctionQueue.createMany({ data: queueData });

    const queue = await prisma.auctionQueue.findMany({
      where: { auctionId },
      orderBy: { position: 'asc' },
      include: { player: { include: { category: true } } },
    });

    res.json({ success: true, data: queue });
  } catch (err) {
    next(err);
  }
}));

// PATCH /api/queue/reorder — drag-drop reorder
queueRouter.patch('/reorder', authenticate, h(async (req, res, next) => {
  try {
    const { items } = z.object({
      items: z.array(z.object({ id: z.string(), position: z.number() })),
    }).parse(req.body);

    await Promise.all(
      items.map(item => prisma.auctionQueue.update({
        where: { id: item.id },
        data: { position: item.position },
      }))
    );

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}));

// DELETE /api/queue/:id — remove one entry from queue
queueRouter.delete('/:id', authenticate, h(async (req, res, next) => {
  try {
    const { id } = req.params as Record<string, string>;
    await prisma.auctionQueue.delete({ where: { id } });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
}));
