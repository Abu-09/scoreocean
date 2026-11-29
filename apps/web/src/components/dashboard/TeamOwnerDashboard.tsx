'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';
import Link from 'next/link';

export function TeamOwnerDashboard() {
  const { user } = useAuthStore();

  const { data: myTeams = [] } = useQuery({
    queryKey: ['my-teams'],
    queryFn: () => api.get(`/teams?ownerId=${user?.id}`).then(r => r.data.data),
    enabled: !!user,
  });

  const { data: tourData } = useQuery({
    queryKey: ['tournaments-open'],
    queryFn: () => api.get('/tournaments?status=REGISTRATION_OPEN').then(r => r.data.data),
  });

  const openTournaments = tourData?.tournaments ?? [];

  return (
    <div className="p-6 space-y-8">
      <div>
        <h1 className="text-2xl font-black text-white">Welcome, {user?.name} 👋</h1>
        <p className="text-white/50 text-sm">Team Owner Dashboard</p>
      </div>

      {/* My teams */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-white/50 uppercase tracking-wider">My Teams</h2>
          <Link href="/my-team" className="text-xs text-ocean-400 hover:text-ocean-300">Manage →</Link>
        </div>
        {(myTeams as any[]).length === 0 ? (
          <div className="bg-white/5 border border-white/10 rounded-xl p-8 text-center">
            <div className="text-4xl mb-3">🛡</div>
            <p className="text-white/40 text-sm mb-3">You have no teams yet</p>
            <Link href="/my-team"
              className="bg-ocean-500 hover:bg-ocean-400 text-white text-sm font-semibold px-5 py-2 rounded-lg transition-colors">
              Create a Team
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(myTeams as any[]).map((t: any) => (
              <div key={t.id} className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
                <div className="h-1.5" style={{ backgroundColor: t.color ?? '#01AAF0' }} />
                <div className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-bold text-white">{t.name}</p>
                    <span className="text-xs text-white/40">{t.playerCount} players</span>
                  </div>
                  <div className="text-xs text-white/40">
                    Purse: {t.purseRemaining?.toLocaleString()} remaining
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Open tournaments */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-white/50 uppercase tracking-wider">Open for Registration</h2>
          <Link href="/tournaments" className="text-xs text-ocean-400 hover:text-ocean-300">Browse all →</Link>
        </div>
        <div className="space-y-2">
          {openTournaments.slice(0, 4).map((t: any) => (
            <Link key={t.id} href={`/tournaments/${t.id}`}
              className="flex items-center justify-between bg-white/5 hover:bg-white/8 border border-white/10 rounded-xl px-5 py-3 transition-colors">
              <div>
                <p className="font-semibold text-white text-sm">{t.name}</p>
                <p className="text-xs text-white/40">{t.sport} · {t.city}</p>
              </div>
              <span className="text-xs bg-ocean-500/10 text-ocean-400 px-2 py-0.5 rounded-full">
                Registration Open
              </span>
            </Link>
          ))}
          {openTournaments.length === 0 && (
            <div className="text-center py-8 border border-white/5 rounded-xl text-white/30 text-sm">
              No tournaments open for registration right now
            </div>
          )}
        </div>
      </section>

      {/* Quick links */}
      <div className="grid grid-cols-2 gap-3">
        <Link href="/scout"
          className="flex items-center gap-3 bg-white/5 hover:bg-white/8 border border-white/10 rounded-xl p-4 transition-colors">
          <span className="text-2xl">🔍</span>
          <div>
            <p className="text-sm font-semibold text-white">Scout Players</p>
            <p className="text-xs text-white/40">Find players for your team</p>
          </div>
        </Link>
        <Link href="/tournaments"
          className="flex items-center gap-3 bg-white/5 hover:bg-white/8 border border-white/10 rounded-xl p-4 transition-colors">
          <span className="text-2xl">🏆</span>
          <div>
            <p className="text-sm font-semibold text-white">Browse Tournaments</p>
            <p className="text-xs text-white/40">Register your team</p>
          </div>
        </Link>
      </div>
    </div>
  );
}
