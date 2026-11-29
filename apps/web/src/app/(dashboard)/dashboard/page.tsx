'use client';

import { useAuthStore } from '@/store/auth-store';
import { getDashboardVariant, UserRole } from '@/lib/rbac';
import { AdminDashboard }     from '@/components/dashboard/AdminDashboard';
import { OrganizerDashboard } from '@/components/dashboard/OrganizerDashboard';
import { AuctioneerDashboard } from '@/components/dashboard/AuctioneerDashboard';
import { TeamOwnerDashboard } from '@/components/dashboard/TeamOwnerDashboard';
import { PlayerDashboard }    from '@/components/dashboard/PlayerDashboard';
import { SpectatorDashboard } from '@/components/dashboard/SpectatorDashboard';

export default function DashboardPage() {
  const { user } = useAuthStore();
  const variant  = getDashboardVariant((user?.role ?? 'SPECTATOR') as UserRole);

  if (!user) return <div className="p-6 text-white/40">Loading…</div>;

  switch (variant) {
    case 'admin':      return <AdminDashboard />;
    case 'organizer':  return <OrganizerDashboard />;
    case 'auctioneer': return <AuctioneerDashboard />;
    case 'team_owner': return <TeamOwnerDashboard />;
    case 'player':     return <PlayerDashboard />;
    default:           return <SpectatorDashboard />;
  }
}
