import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/error-handler';

export const publicRouter = Router();

// GET /api/public/auction/:code — public spectator data (no auth)
publicRouter.get('/auction/:code', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const auction = await prisma.auction.findUnique({
      where: { publicCode: req.params.code },
      include: {
        categories: { orderBy: { sortOrder: 'asc' } },
        teams: {
          include: {
            soldPlayers: {
              include: { player: { include: { category: true } } },
              orderBy: { soldAt: 'desc' },
            },
          },
        },
        tournament: { select: { name: true, sport: true } },
      },
    });
    if (!auction) throw new AppError(404, 'Auction not found', 'NOT_FOUND');

    // Mask sensitive settings for public view
    const { settings, ...publicAuction } = auction;
    const publicSettings = settings as any;

    res.json({
      success: true,
      data: {
        ...publicAuction,
        currencyUnit: publicSettings.currencyUnit,
        currencyLabel: publicSettings.currencyLabel,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/public/auction/:code/live — current live state (for overlay)
publicRouter.get('/auction/:code/live', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const auction = await prisma.auction.findUnique({
      where: { publicCode: req.params.code },
      select: {
        id: true,
        name: true,
        status: true,
        mode: true,
        settings: true,
        teams: {
          select: {
            id: true,
            name: true,
            shortName: true,
            logo: true,
            color: true,
            purseRemaining: true,
            playerCount: true,
          },
        },
      },
    });
    if (!auction) throw new AppError(404, 'Auction not found', 'NOT_FOUND');

    // Get current IN_AUCTION player
    const currentPlayer = await prisma.auctionPlayer.findFirst({
      where: { auctionId: auction.id, status: 'IN_AUCTION' },
      include: { category: true },
    });

    // Get current top bid
    let topBid = null;
    if (currentPlayer) {
      topBid = await prisma.bid.findFirst({
        where: { auctionId: auction.id, playerId: currentPlayer.id },
        orderBy: { amount: 'desc' },
        include: { team: { select: { id: true, name: true, color: true } } },
      });
    }

    res.json({
      success: true,
      data: {
        auction: { id: auction.id, name: auction.name, status: auction.status, mode: auction.mode },
        currentPlayer,
        topBid,
        teams: auction.teams,
      },
    });
  } catch (err) {
    next(err);
  }
});
