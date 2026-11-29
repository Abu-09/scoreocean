import { create } from 'zustand';
import type { LiveAuctionState, LivePlayerSlot } from '@scoreocean/shared';

interface TeamInStore {
  id: string;
  name: string;
  shortName?: string;
  logo?: string;
  color?: string;
  purseRemaining: number;
  purseSpent: number;
  playerCount: number;
}

interface AuctionStore {
  liveState: LiveAuctionState | null;
  timerRemaining: number;
  teams: TeamInStore[];

  // Full state sync on join
  setLiveState: (state: any) => void;

  // Player nominated — goes live on the block
  setCurrentPlayer: (player: LivePlayerSlot, baseBid: number, timerSeconds: number) => void;

  // Player sold / unsold — clear current player
  clearCurrentPlayer: () => void;

  // Bid update
  updateBid: (data: { amount: number; teamId: string; teamName: string; timerRemaining: number }) => void;

  // Timer tick
  updateTimer: (remaining: number) => void;

  // Team purse changed
  updatePurse: (data: { teamId: string; purseRemaining: number; purseSpent: number; playerCount: number }) => void;

  // Update teams list
  setTeams: (teams: TeamInStore[]) => void;

  reset: () => void;
}

export const useAuctionStore = create<AuctionStore>((set, get) => ({
  liveState: null,
  timerRemaining: 0,
  teams: [],

  setLiveState: (state: any) => {
    set({
      liveState: { ...(get().liveState ?? {}), ...state } as LiveAuctionState,
      timerRemaining: state.timerRemaining ?? get().timerRemaining,
      teams: state.teams ?? get().teams,
    });
  },

  setCurrentPlayer: (player, baseBid, timerSeconds) => {
    set(s => ({
      timerRemaining: timerSeconds,
      liveState: s.liveState
        ? {
            ...s.liveState,
            currentPlayer: player,
            currentHighBid: baseBid,
            currentHighTeamId: undefined,
            currentHighTeamName: undefined,
          }
        : ({
            auctionId: '',
            currentPlayer: player,
            currentHighBid: baseBid,
            currentHighTeamId: undefined,
            currentHighTeamName: undefined,
            timerRemaining: timerSeconds,
            status: 'ACTIVE',
            settings: {} as any,
            round: 1,
          } as LiveAuctionState),
    }));
  },

  clearCurrentPlayer: () => {
    set(s => ({
      liveState: s.liveState
        ? {
            ...s.liveState,
            currentPlayer: undefined,
            currentHighBid: undefined,
            currentHighTeamId: undefined,
            currentHighTeamName: undefined,
          }
        : null,
      timerRemaining: 0,
    }));
  },

  updateBid: ({ amount, teamId, teamName, timerRemaining }) =>
    set(s => ({
      timerRemaining,
      liveState: s.liveState
        ? { ...s.liveState, currentHighBid: amount, currentHighTeamId: teamId, currentHighTeamName: teamName }
        : null,
    })),

  updateTimer: (remaining) => set({ timerRemaining: remaining }),

  updatePurse: ({ teamId, purseRemaining, purseSpent, playerCount }) =>
    set(s => ({
      teams: s.teams.map(t =>
        t.id === teamId ? { ...t, purseRemaining, purseSpent, playerCount } : t,
      ),
    })),

  setTeams: (teams) => set({ teams }),

  reset: () => set({ liveState: null, timerRemaining: 0, teams: [] }),
}));
