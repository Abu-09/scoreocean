'use client';

import { useEffect, useCallback } from 'react';
import { connectSocket } from '@/lib/socket';
import { SOCKET_EVENTS } from '@scoreocean/shared';
import { useAuctionStore } from '@/store/auction-store';

export function useAuctionSocket(auctionId: string) {
  const setLiveState      = useAuctionStore(s => s.setLiveState);
  const setCurrentPlayer  = useAuctionStore(s => s.setCurrentPlayer);
  const clearCurrentPlayer= useAuctionStore(s => s.clearCurrentPlayer);
  const updateBid         = useAuctionStore(s => s.updateBid);
  const updateTimer       = useAuctionStore(s => s.updateTimer);
  const updatePurse       = useAuctionStore(s => s.updatePurse);
  const setTeams          = useAuctionStore(s => s.setTeams);

  // ── Actions sent to server ──────────────────────────────────────────────────

  const placeBid = useCallback((teamId: string, amount: number) => {
    if (!auctionId) return;
    connectSocket().emit(SOCKET_EVENTS.PLACE_BID, { auctionId, teamId, amount });
  }, [auctionId]);

  const nextPlayer = useCallback((playerId?: string) => {
    if (!auctionId) return;
    connectSocket().emit(SOCKET_EVENTS.NEXT_PLAYER, { auctionId, playerId });
  }, [auctionId]);

  const confirmSold = useCallback(() => {
    if (!auctionId) return;
    connectSocket().emit('player:confirm_sold', { auctionId });
  }, [auctionId]);

  const confirmUnsold = useCallback(() => {
    if (!auctionId) return;
    connectSocket().emit('player:confirm_unsold', { auctionId });
  }, [auctionId]);

  // ── Listen to server events ─────────────────────────────────────────────────

  useEffect(() => {
    if (!auctionId) return;

    const socket = connectSocket();
    socket.emit(SOCKET_EVENTS.JOIN_AUCTION, { auctionId });

    // Full state on join — sets everything including teams
    socket.on(SOCKET_EVENTS.STATE_SYNC, (state: any) => {
      setLiveState(state);
      if (state.teams) setTeams(state.teams);
      // If a player is already IN_AUCTION (rejoining mid-auction)
      if (state.currentPlayer) {
        setCurrentPlayer(
          state.currentPlayer,
          state.topBid?.amount ?? state.currentPlayer.baseBid ?? 0,
          state.timerRemaining ?? 30,
        );
      }
    });

    // ── THE MISSING HANDLER — this is why buttons were disabled ──
    // Server emits PLAYER_NOMINATED when auctioneer clicks Next Player
    socket.on(SOCKET_EVENTS.PLAYER_NOMINATED, (data: { player: any; timerSeconds: number }) => {
      setCurrentPlayer(
        {
          playerId:      data.player.playerId,
          name:          data.player.name,
          photo:         data.player.photo,
          sport:         data.player.sport,
          role:          data.player.role,
          country:       data.player.country,
          categoryId:    data.player.categoryId,
          categoryName:  data.player.categoryName,
          categoryColor: data.player.categoryColor,
          baseBid:       data.player.baseBid,
          stats:         data.player.stats,
        },
        data.player.baseBid,
        data.timerSeconds,
      );
    });

    // Bid raised — update current high bid and reset timer display
    socket.on(SOCKET_EVENTS.BID_UPDATE, (data: { amount: number; teamId: string; teamName: string; timerRemaining: number }) => {
      updateBid(data);
    });

    // Timer countdown
    socket.on(SOCKET_EVENTS.TIMER_TICK, ({ remaining }: { remaining: number }) => {
      updateTimer(remaining);
    });

    // Timer reset after a bid
    socket.on(SOCKET_EVENTS.TIMER_RESET, ({ remaining }: { remaining: number }) => {
      updateTimer(remaining);
    });

    // Player sold — clear current player slot
    socket.on(SOCKET_EVENTS.PLAYER_SOLD, () => {
      clearCurrentPlayer();
    });

    // Player unsold — clear current player slot
    socket.on(SOCKET_EVENTS.PLAYER_UNSOLD, () => {
      clearCurrentPlayer();
    });

    // Team purse changed
    socket.on(SOCKET_EVENTS.PURSE_UPDATE, (data: { teamId: string; purseRemaining: number; purseSpent: number; playerCount: number }) => {
      updatePurse(data);
    });

    // Settings changed live
    socket.on(SOCKET_EVENTS.SETTINGS_UPDATED, (data: { settings: any }) => {
      setLiveState({ settings: data.settings });
    });

    // Auction error — log to console for now
    socket.on(SOCKET_EVENTS.AUCTION_ERROR, (data: { message: string }) => {
      console.warn('[Auction Error]', data.message);
    });

    return () => {
      socket.emit(SOCKET_EVENTS.LEAVE_AUCTION, { auctionId });
      socket.off(SOCKET_EVENTS.STATE_SYNC);
      socket.off(SOCKET_EVENTS.PLAYER_NOMINATED);
      socket.off(SOCKET_EVENTS.BID_UPDATE);
      socket.off(SOCKET_EVENTS.TIMER_TICK);
      socket.off(SOCKET_EVENTS.TIMER_RESET);
      socket.off(SOCKET_EVENTS.PLAYER_SOLD);
      socket.off(SOCKET_EVENTS.PLAYER_UNSOLD);
      socket.off(SOCKET_EVENTS.PURSE_UPDATE);
      socket.off(SOCKET_EVENTS.SETTINGS_UPDATED);
      socket.off(SOCKET_EVENTS.AUCTION_ERROR);
    };
  }, [auctionId, setLiveState, setCurrentPlayer, clearCurrentPlayer, updateBid, updateTimer, updatePurse, setTeams]);

  return { placeBid, nextPlayer, confirmSold, confirmUnsold };
}
