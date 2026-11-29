'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth-store';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { NAV_BY_ROLE, getRoleLabel, getRoleBadgeStyle, UserRole } from '@/lib/rbac';
import { useState } from 'react';

export function SideNav() {
  const pathname  = usePathname();
  const router    = useRouter();
  const { user, logout } = useAuthStore();
  const [notifOpen, setNotifOpen] = useState(false);

  const role     = (user?.role ?? 'SPECTATOR') as UserRole;
  const navItems = NAV_BY_ROLE[role] ?? NAV_BY_ROLE.SPECTATOR;

  const { data: notifs = [] } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.get('/profiles/notifications').then(r => r.data.data),
    refetchInterval: 30000,
    enabled: !!user,
  });

  function handleLogout() {
    logout();
    router.push('/login');
  }

  return (
    <nav className="w-56 min-h-screen bg-black/30 border-r border-white/10 flex flex-col py-6 px-3 shrink-0">
      {/* Logo */}
      <Link href="/dashboard" className="flex items-center gap-2 px-3 mb-6">
        <div className="w-7 h-7 rounded-full bg-ocean-500 flex items-center justify-center font-bold text-xs text-white">SO</div>
        <span className="font-black text-white text-sm">Score Ocean</span>
      </Link>

      {/* Role badge */}
      {user && (
        <div className={`mx-3 mb-4 px-2.5 py-1 rounded-lg border text-xs font-semibold text-center ${getRoleBadgeStyle(role)}`}>
          {getRoleLabel(role)}
        </div>
      )}

      {/* Nav links — role-specific */}
      <div className="flex-1 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const active = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-ocean-500/20 text-ocean-300'
                  : 'text-white/50 hover:text-white hover:bg-white/5'
              }`}
            >
              <span className="text-base w-5 text-center">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </div>

      {/* Notifications bell */}
      <div className="relative mt-2 px-3">
        <button
          onClick={() => setNotifOpen(!notifOpen)}
          className="flex items-center gap-2 w-full text-sm text-white/50 hover:text-white py-2 transition-colors"
        >
          <span className="relative text-base">
            🔔
            {(notifs as any[]).length > 0 && (
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-ocean-500 rounded-full text-[9px] flex items-center justify-center text-white font-bold">
                {(notifs as any[]).length > 9 ? '9+' : (notifs as any[]).length}
              </span>
            )}
          </span>
          <span>Notifications</span>
        </button>

        {notifOpen && (
          <div className="absolute bottom-10 left-0 right-0 mx-0 bg-slate-800 border border-white/10 rounded-xl shadow-xl z-50 max-h-64 overflow-y-auto">
            {(notifs as any[]).length === 0 ? (
              <div className="p-4 text-xs text-white/40 text-center">No notifications</div>
            ) : (
              (notifs as any[]).map((n: any) => (
                <div key={n.id} className="px-3 py-2.5 border-b border-white/5 last:border-0 hover:bg-white/5">
                  <p className="text-xs text-white leading-snug">{n.message}</p>
                  <p className="text-xs text-white/30 mt-0.5">{new Date(n.createdAt).toLocaleDateString()}</p>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* User block */}
      {user && (
        <div className="border-t border-white/10 pt-4 px-3">
          <Link href="/settings" className="flex items-center gap-2 mb-3 hover:opacity-80 transition-opacity">
            <div className="w-7 h-7 rounded-full bg-ocean-600 flex items-center justify-center text-xs font-bold text-white shrink-0">
              {user.name[0].toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white leading-tight truncate">{user.name}</p>
              <p className="text-xs text-white/40 leading-tight">{user.email}</p>
            </div>
          </Link>
          <button onClick={handleLogout} className="text-xs text-white/30 hover:text-red-400 transition-colors">
            Sign out
          </button>
        </div>
      )}
    </nav>
  );
}
