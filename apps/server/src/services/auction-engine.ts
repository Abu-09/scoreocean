import { Server as SocketIOServer } from 'socket.io';
import { prisma } from '../lib/prisma';
import { SOCKET_EVENTS } from '@scoreocean/shared';
import type { AuctionSettings } from '@scoreocean/shared';

interface BidRequest {
  teamId: string;
  amount: number;
  userId: string;
}

/**
 * AuctionEngine — one instance per auction room
 * Manages the live state: current player, timer, bids
 */
export class AuctionEngine {
  private auctionId: string;
  private io: SocketIOServer;
  private timer: NodeJS.Timeout | null = null;
  private timerRemaining = 0;
  private currentPlayerId: string | null = null;
  private currentTopBid: number = 0;
  private currentTopTeamId: string | null = null;
  private currentTopTeamName: string | null = null;
  private currentTopUserId: string | null = null;

  constructor(auctionId: string, io: SocketIOServer) {
    this.auctionId = auctionId;
    this.io = io;
  }

  private get room() {
    return `auction:${this.auctionId}`;
  }

  async getSettings(): Promise<AuctionSettings> {
    const auction = await prisma.auction.findUnique({ where: { id: this.auctionId } });
    return auction!.settings as unknown as AuctionSettings;
  }

  async getState() {
    const auction = await prisma.auction.findUnique({
      where: { id: this.auctionId },
      include: {
        teams: { select: { id: true, name: true, logo: true, color: true, purseRemaining: true, playerCount: true } },
        categories: { orderBy: { sortOrder: 'asc' } },
      },
    });

    let currentPlayer = null;
    let topBid = null;

    if (this.currentPlayerId) {
      currentPlayer = await prisma.auctionPlayer.findUnique({
        where: { id: this.currentPlayerId },
        include: { category: true },
      });
      topBid = {
        amount: this.currentTopBid,
        teamId: this.currentTopTeamId,
        teamName: this.currentTopTeamName,
      };
    }

    return {
      auctionId: this.auctionId,
      status: auction?.status,
      mode: auction?.mode,
      settings: auction?.settings,
      currentPlayer,
      topBid,
      timerRemaining: this.timerRemaining,
      teams: auction?.teams,
      categories: auction?.categories,
    };
  }

  async nominateNextPlayer(playerId?: string) {
    // Stop existing timer
    this.stopTimer();

    // Mark any currently-in-auction player as unsold if not confirmed
    if (this.currentPlayerId) {
      const current = await prisma.auctionPlayer.findUnique({ where: { id: this.currentPlayerId } });
      if (current?.status === 'IN_AUCTION') {
        await prisma.auctionPlayer.update({
          where: { id: this.currentPlayerId },
          data: { status: 'UNSOLD' },
        });
        this.io.to(this.room).emit(SOCKET_EVENTS.PLAYER_UNSOLD, { playerId: this.currentPlayerId });
      }
    }

    let player;
    if (playerId) {
      // Manual selection
      player = await prisma.auctionPlayer.findFirst({
        where: { id: playerId, auctionId: this.auctionId, status: 'AVAILABLE' },
        include: { category: true },
      });
    } else {
      // Try queue first
      const queueEntry = await prisma.auctionQueue.findFirst({
        where: { auctionId: this.auctionId, completed: false },
        orderBy: { position: 'asc' },
        include: { player: { include: { category: true } } },
      });

      if (queueEntry) {
        player = queueEntry.player;
      } else {
        // No queue built — fall back to next AVAILABLE player ordered by category then name
        player = await prisma.auctionPlayer.findFirst({
          where: { auctionId: this.auctionId, status: 'AVAILABLE' },
          include: { category: true },
          orderBy: [{ category: { sortOrder: 'asc' } }, { name: 'asc' }],
        });
      }
    }

    if (!player) {
      this.io.to(this.room).emit(SOCKET_EVENTS.AUCTION_ENDED, { message: 'No more players available' });
      return;
    }

    // Set player to IN_AUCTION
    await prisma.auctionPlayer.update({
      where: { id: player.id },
      data: { status: 'IN_AUCTION' },
    });

    this.currentPlayerId = player.id;
    this.currentTopBid = (player.baseBid ?? (player as any).category?.baseBid ?? 0);
    this.currentTopTeamId = null;
    this.currentTopTeamName = null;
    this.currentTopUserId = null;

    const settings = await this.getSettings();
    this.timerRemaining = settings.bidTimerSeconds;

    this.io.to(this.room).emit(SOCKET_EVENTS.PLAYER_NOMINATED, {
      player: {
        playerId:      player.id,
        name:          player.name,
        photo:         player.photo,
        sport:         player.sport,
        role:          player.role,
        country:       player.country,
        isOverseas:    player.isOverseas,
        categoryId:    (player as any).category?.id ?? '',
        categoryName:  (player as any).category?.name ?? '',
        categoryColor: (player as any).category?.color ?? '#888',
        baseBid:       this.currentTopBid,
        stats:         player.stats,
      },
      timerSeconds: this.timerRemaining,
    });

    this.startTimer();
  }

  async placeBid(req: BidRequest): Promise<{ success: boolean; message?: string }> {
    if (!this.currentPlayerId) {
      return { success: false, message: 'No player currently on auction' };
    }

    const settings = await this.getSettings();
    const minBid = this.currentTopBid + settings.bidIncrement;

    if (req.amount < minBid) {
      return { success: false, message: `Minimum bid is ${settings.currencyUnit}${minBid.toLocaleString()}` };
    }

    // Check team purse
    const team = await prisma.team.findUnique({ where: { id: req.teamId } });
    if (!team) return { success: false, message: 'Team not found' };
    if (req.amount > team.purseRemaining) {
      return { success: false, message: 'Insufficient purse balance' };
    }

    // Check max players
    if (team.playerCount >= settings.maxPlayersPerTeam) {
      return { success: false, message: 'Team has reached maximum player limit' };
    }

    // Record bid
    await prisma.bid.create({
      data: {
        auctionId: this.auctionId,
        playerId: this.currentPlayerId,
        teamId: req.teamId,
        userId: req.userId,
        amount: req.amount,
      },
    });

    this.currentTopBid = req.amount;
    this.currentTopTeamId = req.teamId;
    this.currentTopTeamName = team.name;
    this.currentTopUserId = req.userId;

    // Reset timer on new bid
    this.resetTimer(settings.bidTimerSeconds);

    this.io.to(this.room).emit(SOCKET_EVENTS.BID_UPDATE, {
      playerId: this.currentPlayerId,
      amount: req.amount,
      teamId: req.teamId,
      teamName: team.name,
      timerRemaining: this.timerRemaining,
    });

    return { success: true };
  }

  async confirmSold() {
    if (!this.currentPlayerId || !this.currentTopTeamId) return;

    this.stopTimer();

    const settings = await this.getSettings();

    // Create sold record
    await prisma.soldRecord.create({
      data: {
        auctionId: this.auctionId,
        playerId: this.currentPlayerId,
        teamId: this.currentTopTeamId,
        soldAmount: this.currentTopBid,
        round: 1,
      },
    });

    // Update player status
    await prisma.auctionPlayer.update({
      where: { id: this.currentPlayerId },
      data: { status: 'SOLD' },
    });

    // Update team purse
    const team = await prisma.team.update({
      where: { id: this.currentTopTeamId },
      data: {
        purseSpent: { increment: this.currentTopBid },
        purseRemaining: { decrement: this.currentTopBid },
        playerCount: { increment: 1 },
      },
    });

    // Mark queue entry completed
    await prisma.auctionQueue.updateMany({
      where: { auctionId: this.auctionId, playerId: this.currentPlayerId },
      data: { completed: true },
    });

    // Log
    await prisma.auctionLog.create({
      data: {
        auctionId: this.auctionId,
        eventType: 'PLAYER_SOLD',
        payload: {
          playerId: this.currentPlayerId,
          teamId: this.currentTopTeamId,
          amount: this.currentTopBid,
        } as any,
      },
    });

    this.io.to(this.room).emit(SOCKET_EVENTS.PLAYER_SOLD, {
      playerId: this.currentPlayerId,
      teamId: this.currentTopTeamId,
      teamName: this.currentTopTeamName,
      amount: this.currentTopBid,
    });

    this.io.to(this.room).emit(SOCKET_EVENTS.PURSE_UPDATE, {
      teamId: team.id,
      purseRemaining: team.purseRemaining,
      purseSpent: team.purseSpent,
      playerCount: team.playerCount,
    });

    this.currentPlayerId = null;
    this.currentTopBid = 0;
    this.currentTopTeamId = null;
    this.currentTopTeamName = null;

    // Auto-advance if setting enabled
    if (settings.autoAdvance) {
      setTimeout(() => this.nominateNextPlayer(), 3000);
    }
  }

  async confirmUnsold() {
    if (!this.currentPlayerId) return;
    this.stopTimer();

    await prisma.auctionPlayer.update({
      where: { id: this.currentPlayerId },
      data: { status: 'UNSOLD' },
    });

    await prisma.auctionQueue.updateMany({
      where: { auctionId: this.auctionId, playerId: this.currentPlayerId },
      data: { completed: true },
    });

    this.io.to(this.room).emit(SOCKET_EVENTS.PLAYER_UNSOLD, {
      playerId: this.currentPlayerId,
    });

    this.currentPlayerId = null;
    this.currentTopBid = 0;
    this.currentTopTeamId = null;
  }

  private startTimer() {
    this.timer = setInterval(() => {
      this.timerRemaining -= 1;
      this.io.to(this.room).emit(SOCKET_EVENTS.TIMER_TICK, { remaining: this.timerRemaining });

      if (this.timerRemaining <= 0) {
        this.stopTimer();
        this.io.to(this.room).emit(SOCKET_EVENTS.TIMER_EXPIRED, {
          playerId: this.currentPlayerId,
          topBid: this.currentTopBid,
          topTeamId: this.currentTopTeamId,
        });

        // Auto confirm sold if someone bid, otherwise unsold
        if (this.currentTopTeamId) {
          this.confirmSold();
        } else {
          this.confirmUnsold();
        }
      }
    }, 1000);
  }

  private stopTimer() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private resetTimer(seconds: number) {
    this.stopTimer();
    this.timerRemaining = seconds;
    this.startTimer();
    this.io.to(this.room).emit(SOCKET_EVENTS.TIMER_RESET, { remaining: seconds });
  }
}
