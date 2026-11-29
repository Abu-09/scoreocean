export type UserRole = 'SUPER_ADMIN' | 'AUCTIONEER' | 'TEAM_OWNER' | 'SPECTATOR' | 'SCORER' | 'PLAYER' | 'ORGANIZATION';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  avatar?: string;
  isVerified: boolean;
  createdAt: Date;
}
