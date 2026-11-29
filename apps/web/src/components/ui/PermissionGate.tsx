'use client';

import { usePermission } from '@/hooks/use-permission';
import { UserRole } from '@/lib/rbac';

interface Props {
  requiredRoles?: UserRole[];
  permission?: keyof ReturnType<typeof usePermission>['can'];
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Hides children if the current user lacks the required role or permission.
 * Usage:
 *   <PermissionGate permission="createTournament">
 *     <CreateTournamentButton />
 *   </PermissionGate>
 *
 *   <PermissionGate requiredRoles={['SUPER_ADMIN', 'ORGANIZATION']}>
 *     <AdminOnlySection />
 *   </PermissionGate>
 */
export function PermissionGate({ requiredRoles, permission, fallback = null, children }: Props) {
  const { role, can } = usePermission();

  if (requiredRoles && !requiredRoles.includes(role)) return <>{fallback}</>;
  if (permission && !can[permission]) return <>{fallback}</>;
  return <>{children}</>;
}
