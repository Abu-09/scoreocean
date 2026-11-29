/**
 * Role-Based Access Control
 * Single source of truth for what each role can see and do.
 */

export type UserRole =
  | 'SUPER_ADMIN'
  | 'ORGANIZATION'
  | 'AUCTIONEER'
  | 'TEAM_OWNER'
  | 'PLAYER'
  | 'SPECTATOR'
  | 'SCORER';

// ─── Navigation items per role ────────────────────────────────────────────────

export interface NavItem {
  href: string;
  icon: string;
  label: string;
}

export const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  SUPER_ADMIN: [
    { href: '/dashboard',   icon: '🏠', label: 'Dashboard' },
    { href: '/tournaments', icon: '🏆', label: 'Tournaments' },
    { href: '/auctions',    icon: '🔨', label: 'Auctions' },
    { href: '/players',     icon: '👤', label: 'Players' },
    { href: '/teams',       icon: '🛡',  label: 'Teams' },
    { href: '/analytics',   icon: '📊', label: 'Analytics' },
    { href: '/scout',       icon: '🔍', label: 'Scout Mode' },
    { href: '/settings',    icon: '⚙️', label: 'Settings' },
  ],

  ORGANIZATION: [
    { href: '/dashboard',   icon: '🏠', label: 'Dashboard' },
    { href: '/tournaments', icon: '🏆', label: 'My Tournaments' },
    { href: '/auctions',    icon: '🔨', label: 'My Auctions' },
    { href: '/players',     icon: '👤', label: 'Players' },
    { href: '/teams',       icon: '🛡',  label: 'Teams' },
    { href: '/analytics',   icon: '📊', label: 'Analytics' },
    { href: '/settings',    icon: '⚙️', label: 'Settings' },
  ],

  AUCTIONEER: [
    { href: '/dashboard',   icon: '🏠', label: 'Dashboard' },
    { href: '/auctions',    icon: '🔨', label: 'My Auctions' },
    { href: '/players',     icon: '👤', label: 'Players' },
    { href: '/teams',       icon: '🛡',  label: 'Teams' },
    { href: '/analytics',   icon: '📊', label: 'Analytics' },
    { href: '/settings',    icon: '⚙️', label: 'Settings' },
  ],

  TEAM_OWNER: [
    { href: '/dashboard',       icon: '🏠', label: 'Dashboard' },
    { href: '/my-team',         icon: '🛡',  label: 'My Team' },
    { href: '/tournaments',     icon: '🏆', label: 'Browse Tournaments' },
    { href: '/scout',           icon: '🔍', label: 'Scout Players' },
    { href: '/settings',        icon: '⚙️', label: 'Settings' },
  ],

  PLAYER: [
    { href: '/dashboard',       icon: '🏠', label: 'Dashboard' },
    { href: '/my-profile',      icon: '👤', label: 'My Profile' },
    { href: '/tournaments',     icon: '🏆', label: 'Browse Tournaments' },
    { href: '/my-stats',        icon: '📊', label: 'My Stats' },
    { href: '/settings',        icon: '⚙️', label: 'Settings' },
  ],

  SPECTATOR: [
    { href: '/dashboard',       icon: '🏠', label: 'Dashboard' },
    { href: '/tournaments',     icon: '🏆', label: 'Browse Tournaments' },
    { href: '/settings',        icon: '⚙️', label: 'Settings' },
  ],

  SCORER: [
    { href: '/dashboard',       icon: '🏠', label: 'Dashboard' },
    { href: '/scoring',         icon: '📋', label: 'Live Scoring' },
    { href: '/settings',        icon: '⚙️', label: 'Settings' },
  ],
};

// ─── Permission checks ────────────────────────────────────────────────────────

export const PERMISSIONS = {
  canCreateTournament:  (r: UserRole) => ['SUPER_ADMIN', 'ORGANIZATION'].includes(r),
  canCreateAuction:     (r: UserRole) => ['SUPER_ADMIN', 'ORGANIZATION', 'AUCTIONEER'].includes(r),
  canControlAuction:    (r: UserRole) => ['SUPER_ADMIN', 'ORGANIZATION', 'AUCTIONEER'].includes(r),
  canRegisterPlayers:   (r: UserRole) => ['SUPER_ADMIN', 'ORGANIZATION', 'AUCTIONEER'].includes(r),
  canManageTeams:       (r: UserRole) => ['SUPER_ADMIN', 'ORGANIZATION', 'TEAM_OWNER'].includes(r),
  canBidInAuction:      (r: UserRole) => ['SUPER_ADMIN', 'TEAM_OWNER'].includes(r),
  canViewAnalytics:     (r: UserRole) => ['SUPER_ADMIN', 'ORGANIZATION', 'AUCTIONEER'].includes(r),
  canScout:             (r: UserRole) => ['SUPER_ADMIN', 'ORGANIZATION', 'TEAM_OWNER', 'AUCTIONEER'].includes(r),
  canViewAdminPanel:    (r: UserRole) => r === 'SUPER_ADMIN',
} as const;

// ─── Dashboard cards per role ─────────────────────────────────────────────────

export type DashboardVariant =
  | 'admin'
  | 'organizer'
  | 'auctioneer'
  | 'team_owner'
  | 'player'
  | 'spectator';

export function getDashboardVariant(role: UserRole): DashboardVariant {
  switch (role) {
    case 'SUPER_ADMIN':  return 'admin';
    case 'ORGANIZATION': return 'organizer';
    case 'AUCTIONEER':   return 'auctioneer';
    case 'TEAM_OWNER':   return 'team_owner';
    case 'PLAYER':       return 'player';
    default:             return 'spectator';
  }
}

export function getRoleLabel(role: UserRole): string {
  const labels: Record<UserRole, string> = {
    SUPER_ADMIN:  'Super Admin',
    ORGANIZATION: 'Organizer',
    AUCTIONEER:   'Auctioneer',
    TEAM_OWNER:   'Team Owner',
    PLAYER:       'Player',
    SPECTATOR:    'Spectator',
    SCORER:       'Scorer',
  };
  return labels[role] ?? role;
}

export function getRoleBadgeStyle(role: UserRole): string {
  const styles: Record<UserRole, string> = {
    SUPER_ADMIN:  'bg-red-500/10 text-red-400 border-red-500/20',
    ORGANIZATION: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
    AUCTIONEER:   'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
    TEAM_OWNER:   'bg-ocean-500/10 text-ocean-400 border-ocean-500/20',
    PLAYER:       'bg-green-500/10 text-green-400 border-green-500/20',
    SPECTATOR:    'bg-white/5 text-white/40 border-white/10',
    SCORER:       'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
  };
  return styles[role] ?? 'bg-white/5 text-white/40 border-white/10';
}
