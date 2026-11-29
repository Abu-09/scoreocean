import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';

export const categoryRouter = Router();

const categorySchema = z.object({
  auctionId: z.string(),
  name: z.string().min(1),
  color: z.string().default('#FFD700'),
  baseBid: z.number().nonnegative(),
  bidIncrement: z.number().positive(),
  sortOrder: z.number().int().default(0),
});

categoryRouter.get('/', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { auctionId } = req.query as Record<string, string>;
    const categories = await prisma.playerCategory.findMany({
      where: auctionId ? { auctionId } : undefined,
      orderBy: { sortOrder: 'asc' },
      include: { _count: { select: { players: true } } },
    });
    res.json({ success: true, data: categories });
  } catch (err) {
    next(err);
  }
});

categoryRouter.post('/', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const body = categorySchema.parse(req.body);
    const category = await prisma.playerCategory.create({ data: body });
    res.status(201).json({ success: true, data: category });
  } catch (err) {
    next(err);
  }
});

categoryRouter.patch('/:id', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const body = categorySchema.partial().omit({ auctionId: true }).parse(req.body);
    const category = await prisma.playerCategory.update({ where: { id: req.params.id }, data: body });
    res.json({ success: true, data: category });
  } catch (err) {
    next(err);
  }
});

categoryRouter.delete('/:id', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    await prisma.playerCategory.delete({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Category deleted' });
  } catch (err) {
    next(err);
  }
});
