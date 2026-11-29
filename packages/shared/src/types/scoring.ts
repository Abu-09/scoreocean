export type MatchStatus = 'UPCOMING' | 'LIVE' | 'COMPLETED' | 'ABANDONED';
export type InningsStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';

export interface Tournament {
  id: string;
  name: string;
  sport: string;
  format?: string;
  startDate?: Date;
  endDate?: Date;
  venue?: string;
  logoUrl?: string;
  createdBy: string;
  createdAt: Date;
}

export interface Match {
  id: string;
  tournamentId: string;
  homeTeamId: string;
  awayTeamId: string;
  status: MatchStatus;
  venue?: string;
  scheduledAt?: Date;
  sport: string;
  format?: string;
  scorecardData?: Record<string, unknown>;
  createdAt: Date;
}

export interface CricketScorecard {
  matchId: string;
  innings: CricketInnings[];
  currentInningsIndex: number;
}

export interface CricketInnings {
  inningsNumber: number;
  battingTeamId: string;
  bowlingTeamId: string;
  status: InningsStatus;
  runs: number;
  wickets: number;
  overs: number;
  balls: number;
  extras: CricketExtras;
  battingEntries: BattingEntry[];
  bowlingEntries: BowlingEntry[];
  fallOfWickets: FallOfWicket[];
}

export interface CricketExtras {
  wides: number;
  noBalls: number;
  byes: number;
  legByes: number;
  penalty: number;
  total: number;
}

export interface BattingEntry {
  playerId: string;
  playerName: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  dismissal?: string;
  dismissedBy?: string;
  isOnStrike: boolean;
  position: number;
}

export interface BowlingEntry {
  playerId: string;
  playerName: string;
  overs: number;
  maidens: number;
  runs: number;
  wickets: number;
  economy: number;
  wides: number;
  noBalls: number;
}

export interface FallOfWicket {
  wicketNumber: number;
  runs: number;
  overs: number;
  playerId: string;
  playerName: string;
}
