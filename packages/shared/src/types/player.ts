export type PlayerStatus = 'AVAILABLE' | 'IN_AUCTION' | 'SOLD' | 'UNSOLD' | 'WITHDRAWN';

export interface PlayerCategory {
  id: string;
  auctionId: string;
  name: string;
  color: string;
  baseBid: number;
  bidIncrement: number;
  sortOrder: number;
}

export interface Player {
  id: string;
  auctionId: string;
  categoryId?: string;
  name: string;
  photo?: string;
  sport: string;
  role?: string;
  country?: string;
  isOverseas: boolean;
  baseBid?: number;
  status: PlayerStatus;
  stats?: Record<string, string | number>;
  jerseyNumber?: number;
  age?: number;
  createdAt: Date;
}

export interface AuctionQueue {
  id: string;
  auctionId: string;
  playerId: string;
  position: number;
  selectionMethod: string;
  round: number;
  completed: boolean;
}
