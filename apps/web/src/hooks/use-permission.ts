'use client';

import { useAuthStore } from '@/store/auth-store';
import { PERMISSIONS, UserRole } from '@/lib/rbac';

/**
 * Returns permission helpers for the current logged-in user.
 * Usage: const { can } = usePermission();
 *        if (can.createTournament) { ... }
 */
export function usePermission() {
  const user = useAuthStore(s => s.user);
  const role = (user?.role ?? 'SPECTATOR') as UserRole;

  return {
    role,
    can: {
      createTournament: PERMISSIONS.canCreateTournament(role),
      createAuction:    PERMISSIONS.canCreateAuction(role),
      controlAuction:   PERMISSIONS.canControlAuction(role),
      registerPlayers:  PERMISSIONS.canRegisterPlayers(role),
      manageTeams:      PERMISSIONS.canManageTeams(role),
      bidInAuction:     PERMISSIONS.canBidInAuction(role),
      viewAnalytics:    PERMISSIONS.canViewAnalytics(role),
      scout:            PERMISSIONS.canScout(role),
      viewAdminPanel:   PERMISSIONS.canViewAdminPanel(role),
    },
  };
}
