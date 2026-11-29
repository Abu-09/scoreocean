import { Server as SocketIOServer, Socket } from 'socket.io';
import { SOCKET_EVENTS } from '@scoreocean/shared';
import { AuctionEngine } from '../services/auction-engine';
import { verifyToken } from '../utils/jwt';

const engines = new Map<string, AuctionEngine>();

function getEngine(auctionId: string, io: SocketIOServer): AuctionEngine {
  if (!engines.has(auctionId)) {
    engines.set(auctionId, new AuctionEngine(auctionId, io));
  }
  return engines.get(auctionId)!;
}

export function registerSocketHandlers(io: SocketIOServer) {
  io.on('connection', (socket: Socket) => {
    console.log(`Socket connected: ${socket.id}`);

    // Parse user from handshake auth token
    let userId: string | null = null;
    let userRole: string | null = null;
    try {
      const token = socket.handshake.auth?.token as string;
      if (token) {
        const payload = verifyToken(token);
        userId = payload.id;
        userRole = payload.role;
      }
    } catch {
      // anonymous / spectator connection — allowed
    }

    // ─── Join auction room ──────────────────────────────────────────────────
    socket.on(SOCKET_EVENTS.JOIN_AUCTION, async (data: { auctionId: string }) => {
      const { auctionId } = data;
      socket.join(`auction:${auctionId}`);

      const engine = getEngine(auctionId, io);
      const state = await engine.getState();

      // Send full current state to the joining client
      socket.emit(SOCKET_EVENTS.STATE_SYNC, state);
    });

    // ─── Leave auction room ─────────────────────────────────────────────────
    socket.on(SOCKET_EVENTS.LEAVE_AUCTION, (data: { auctionId: string }) => {
      socket.leave(`auction:${data.auctionId}`);
    });

    // ─── Place bid ──────────────────────────────────────────────────────────
    socket.on(SOCKET_EVENTS.PLACE_BID, async (data: { auctionId: string; teamId: string; amount: number }) => {
      if (!userId) {
        socket.emit(SOCKET_EVENTS.AUCTION_ERROR, { message: 'Authentication required to bid' });
        return;
      }

      const engine = getEngine(data.auctionId, io);
      const result = await engine.placeBid({
        teamId: data.teamId,
        amount: data.amount,
        userId,
      });

      if (!result.success) {
        socket.emit(SOCKET_EVENTS.AUCTION_ERROR, { message: result.message });
      }
    });

    // ─── Auctioneer: nominate next player ───────────────────────────────────
    socket.on(SOCKET_EVENTS.NEXT_PLAYER, async (data: { auctionId: string; playerId?: string }) => {
      if (!userId || !['SUPER_ADMIN', 'AUCTIONEER'].includes(userRole || '')) {
        socket.emit(SOCKET_EVENTS.AUCTION_ERROR, { message: 'Only auctioneers can advance players' });
        return;
      }

      const engine = getEngine(data.auctionId, io);
      await engine.nominateNextPlayer(data.playerId);
    });

    // ─── Auctioneer: mark sold ──────────────────────────────────────────────
    socket.on('player:confirm_sold', async (data: { auctionId: string }) => {
      if (!userId || !['SUPER_ADMIN', 'AUCTIONEER'].includes(userRole || '')) return;
      const engine = getEngine(data.auctionId, io);
      await engine.confirmSold();
    });

    // ─── Auctioneer: mark unsold ────────────────────────────────────────────
    socket.on('player:confirm_unsold', async (data: { auctionId: string }) => {
      if (!userId || !['SUPER_ADMIN', 'AUCTIONEER'].includes(userRole || '')) return;
      const engine = getEngine(data.auctionId, io);
      await engine.confirmUnsold();
    });

    // ─── Disconnect ─────────────────────────────────────────────────────────
    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });
}
