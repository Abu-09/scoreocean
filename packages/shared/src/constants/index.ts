export const SPORTS = [
  'Cricket',
  'Football',
  'Kabaddi',
  'Volleyball',
  'Basketball',
  'Hockey',
  'Tennis',
  'Badminton',
  'Other',
] as const;

export type Sport = (typeof SPORTS)[number];

export const CRICKET_ROLES = ['Batsman', 'Bowler', 'All-rounder', 'Wicket-keeper', 'Wicket-keeper Batsman'];
export const FOOTBALL_ROLES = ['Goalkeeper', 'Defender', 'Midfielder', 'Forward', 'Striker'];
export const KABADDI_ROLES = ['Raider', 'Defender', 'All-rounder'];
export const VOLLEYBALL_ROLES = ['Setter', 'Outside Hitter', 'Opposite', 'Middle Blocker', 'Libero'];

export const SPORT_ROLES: Record<string, string[]> = {
  Cricket: CRICKET_ROLES,
  Football: FOOTBALL_ROLES,
  Kabaddi: KABADDI_ROLES,
  Volleyball: VOLLEYBALL_ROLES,
};

export const DEFAULT_AUCTION_SETTINGS = {
  purseTotal: 1000000,
  currencyUnit: '₹',
  currencyLabel: 'Rupees',
  baseBid: 100000,
  bidIncrement: 10000,
  minPlayersPerTeam: 11,
  maxPlayersPerTeam: 25,
  bidTimerSeconds: 30,
  unsoldRounds: 1,
  playerSelectionMethod: 'SEQUENTIAL' as const,
  bidMode: 'REALTIME' as const,
  autoAdvance: false,
  allowRTIOverride: false,
};

export const CURRENCY_PRESETS = [
  { unit: '₹', label: 'Rupees (INR)' },
  { unit: '$', label: 'Dollars (USD)' },
  { unit: '€', label: 'Euros (EUR)' },
  { unit: '£', label: 'Pounds (GBP)' },
  { unit: 'Pts', label: 'Points' },
  { unit: 'Coins', label: 'Coins' },
];

export const DEFAULT_CATEGORIES = [
  { name: 'Platinum', color: '#E5E4E2', baseBid: 500000, bidIncrement: 50000, sortOrder: 1 },
  { name: 'Gold', color: '#FFD700', baseBid: 200000, bidIncrement: 20000, sortOrder: 2 },
  { name: 'Silver', color: '#C0C0C0', baseBid: 100000, bidIncrement: 10000, sortOrder: 3 },
  { name: 'Bronze', color: '#CD7F32', baseBid: 50000, bidIncrement: 5000, sortOrder: 4 },
];

export const TOURNAMENT_FORMATS = ['LEAGUE', 'KNOCKOUT', 'GROUP_KNOCKOUT'] as const;
export type TournamentFormat = (typeof TOURNAMENT_FORMATS)[number];
