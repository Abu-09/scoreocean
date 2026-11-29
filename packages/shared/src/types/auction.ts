export type AuctionMode = 'TRIAL' | 'LIVE';
export type AuctionStatus = 'DRAFT' | 'SCHEDULED' | 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'CANCELLED';
export type PlayerSelectionMethod = 'MANUAL' | 'RANDOM' | 'SEQUENTIAL';
export type BidMode = 'REALTIME' | 'TIMED_AUTO' | 'BOTH';

export interface AuctionSettings {
  purseTotal: number;
  currencyUnit: string;
  currencyLabel: string;
  baseBid: number;
  bidIncrement: number;
  minPlayersPerTeam: number;
  maxPlayersPerTeam: number;
  bidTimerSeconds: number;
  unsoldRounds: number;
  playerSelectionMethod: PlayerSelectionMethod;
  bidMode: BidMode;
  autoAdvance: boolean;
  allowRTIOverride: boolean;
}

export interface Auction {
  id: string;
  tournamentId: string;
  name: string;
  description?: string;
  sport: string;
  mode: AuctionMode;
  status: AuctionStatus;
  settings: AuctionSettings;
  publicCode: string;
  startTime?: Date;
  endTime?: Date;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface LiveAuctionState {
  auctionId: string;
  currentPlayer?: LivePlayerSlot;
  currentHighBid?: number;
  currentHighTeamId?: string;
  currentHighTeamName?: string;
  timerRemaining: number;
  status: AuctionStatus;
  settings: AuctionSettings;
  round: number;
}

export interface LivePlayerSlot {
  playerId: string;
  name: string;
  photo?: string;
  sport: string;
  role?: string;
  country?: string;
  isOverseas?: boolean;
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  baseBid: number;
  stats?: Record<string, string | number>;
}

export interface BidEvent {
  id: string;
  auctionId: string;
  playerId: string;
  teamId: string;
  teamName: string;
  amount: number;
  timestamp: Date;
}

export interface SoldRecord {
  id: string;
  auctionId: string;
  playerId: string;
  teamId: string;
  soldAmount: number;
  round: number;
  soldAt: Date;
}
