export interface Team {
  id: string;
  auctionId: string;
  tournamentId: string;
  name: string;
  shortName?: string;
  logo?: string;
  color?: string;
  ownerId?: string;
  purseTotal: number;
  purseSpent: number;
  purseRemaining: number;
  playerCount: number;
  createdAt: Date;
}

export interface TeamRoster {
  teamId: string;
  players: RosterPlayer[];
}

export interface RosterPlayer {
  playerId: string;
  name: string;
  photo?: string;
  role?: string;
  categoryName: string;
  soldAmount: number;
  jerseyNumber?: number;
}
