'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import Link from 'next/link';

export function SpectatorDashboard() {
  const { data: tourData } = useQuery({
    queryKey: ['tournaments-public'],
    queryFn: () => api.get('/tournaments').then(r => r.data.data),
  });

  const tournaments = tourData?.tournaments ?? [];

  return (
    <div className="p-6 space-y-8">
      <div>
        <h1 className="text-2xl font-black text-white">Welcome to Score Ocean 🌊</h1>
        <p className="text-white/50 text-sm">Browse live tournaments and auctions</p>
      </div>

      <div className="bg-ocean-500/10 border border-ocean-500/30 rounded-xl p-5">
        <p className="text-sm text-white font-semibold mb-1">You are signed in as a Spectator</p>
        <p className="text-xs text-ocean-300">
          You can browse tournaments and watch live auctions. To participate, you need a Player, Team Owner, or Organizer account.
        </p>
      </div>

      <section>
        <h2 className="text-sm font-semibold text-white/50 uppercase tracking-wider mb-3">Active Tournaments</h2>
        <div className="space-y-2">
          {(tournaments as any[]).filter((t: any) => ['ACTIVE', 'REGISTRATION_OPEN'].includes(t.status)).map((t: any) => (
            <Link key={t.id} href={`/tournaments/${t.id}`}
              className="flex items-center justify-between bg-white/5 hover:bg-white/8 border border-white/10 rounded-xl px-5 py-3 transition-colors">
              <div>
                <p className="font-semibold text-white text-sm">{t.name}</p>
                <p className="text-xs text-white/40">{t.sport} · {t.city}</p>
              </div>
              <span className="text-xs bg-green-500/10 text-green-400 px-2 py-0.5 rounded-full">{t.status?.replace('_', ' ')}</span>
            </Link>
          ))}
          {tournaments.length === 0 && (
            <div className="text-center py-10 border border-white/5 rounded-xl text-white/30 text-sm">No active tournaments</div>
          )}
        </div>
      </section>
    </div>
  );
}
