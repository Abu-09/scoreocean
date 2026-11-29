import { Router, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';

export const analyticsRouter = Router();

// GET /api/analytics/auction/:id — full auction analytics
analyticsRouter.get('/auction/:id', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const auctionId = req.params.id;

    const [
      totalPlayers,
      soldPlayers,
      unsoldPlayers,
      totalBids,
      teams,
      categoryBreakdown,
      topSales,
      bidTimeline,
    ] = await Promise.all([
      prisma.auctionPlayer.count({ where: { auctionId } }),
      prisma.auctionPlayer.count({ where: { auctionId, status: 'SOLD' } }),
      prisma.auctionPlayer.count({ where: { auctionId, status: 'UNSOLD' } }),
      prisma.bid.count({ where: { auctionId } }),
      prisma.team.findMany({
        where: { auctionId },
        include: {
          soldPlayers: {
            include: { player: { include: { category: true } } },
          },
        },
      }),
      prisma.soldRecord.groupBy({
        by: ['auctionId'],
        where: { auctionId },
        _sum: { soldAmount: true },
        _count: true,
      }),
      prisma.soldRecord.findMany({
        where: { auctionId },
        include: { player: { include: { category: true } }, team: true },
        orderBy: { soldAmount: 'desc' },
        take: 10,
      }),
      prisma.bid.findMany({
        where: { auctionId },
        include: { team: { select: { name: true } } },
        orderBy: { createdAt: 'asc' },
        take: 100,
      }),
    ]);

    const soldAmounts = await prisma.soldRecord.aggregate({
      where: { auctionId },
      _sum: { soldAmount: true },
      _avg: { soldAmount: true },
      _max: { soldAmount: true },
      _min: { soldAmount: true },
    });

    res.json({
      success: true,
      data: {
        summary: {
          totalPlayers,
          soldPlayers,
          unsoldPlayers,
          availablePlayers: totalPlayers - soldPlayers - unsoldPlayers,
          totalBids,
          totalSpent: soldAmounts._sum.soldAmount ?? 0,
          avgSoldPrice: soldAmounts._avg.soldAmount ?? 0,
          highestSale: soldAmounts._max.soldAmount ?? 0,
          lowestSale: soldAmounts._min.soldAmount ?? 0,
        },
        teams: teams.map((t) => ({
          id: t.id,
          name: t.name,
          logo: t.logo,
          color: t.color,
          purseTotal: t.purseTotal,
          purseSpent: t.purseSpent,
          purseRemaining: t.purseRemaining,
          playerCount: t.playerCount,
          players: t.soldPlayers.map((sp) => ({
            name: sp.player.name,
            category: sp.player.category?.name,
            soldAmount: sp.soldAmount,
            role: sp.player.role,
          })),
        })),
        topSales,
        bidTimeline,
        categoryBreakdown,
      },
    });
  } catch (err) {
    next(err);
  }
});
