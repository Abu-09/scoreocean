'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import Link from 'next/link';
import { useState } from 'react';
import { PermissionGate } from '@/components/ui/PermissionGate';

export default function TournamentsPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['tournaments'],
    queryFn: () => api.get('/tournaments').then(r => r.data.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/tournaments/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tournaments'] }),
  });

  const tournaments = (data?.tournaments ?? []).filter((t: any) =>
    t.name.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white">Tournaments</h1>
          <p className="text-white/50 text-sm">Manage all your tournaments</p>
        </div>
        <PermissionGate permission="createTournament">
          <Link
            href="/tournaments/new"
            className="bg-ocean-500 hover:bg-ocean-400 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
          >
            + New Tournament
          </Link>
        </PermissionGate>
      </div>

      {/* Search */}
      <input
        type="text"
        placeholder="Search tournaments..."
        value={search}
        onChange={e => setSearch(e.target.value)}
        className="w-full max-w-sm bg-white/5 border border-white/20 text-white placeholder:text-white/30 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-ocean-500"
      />

      {/* List */}
      {isLoading ? (
        <div className="text-white/40 text-sm">Loading...</div>
      ) : tournaments.length === 0 ? (
        <div className="text-center py-16 border border-white/5 rounded-2xl">
          <div className="text-5xl mb-4">🏆</div>
          <p className="text-white/40 mb-4">No tournaments yet</p>
          <Link href="/tournaments/new" className="text-ocean-400 hover:underline text-sm">
            Create your first tournament →
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {tournaments.map((t: any) => (
            <div key={t.id} className="bg-white/5 border border-white/10 rounded-xl p-5 hover:bg-white/8 transition-colors">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-bold text-white text-sm leading-tight">{t.name}</h3>
                  <p className="text-xs text-ocean-300 mt-0.5">{t.sport} · {t.format}</p>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                  t.status === 'ACTIVE' ? 'bg-green-500/10 text-green-400' :
                  t.status === 'REGISTRATION_OPEN' ? 'bg-ocean-500/10 text-ocean-400' :
                  'bg-white/5 text-white/40'
                }`}>{t.status?.replace('_', ' ')}</span>
              </div>
              <div className="flex items-center gap-4 text-xs text-white/40 mb-4">
                {t.city && <span>📍 {t.city}</span>}
                <span>🏟 {t._count?.teams ?? 0} teams</span>
                <span>🔨 {t._count?.auctions ?? 0} auctions</span>
              </div>
              <div className="flex gap-2">
                <Link
                  href={`/tournaments/${t.id}`}
                  className="flex-1 text-center text-xs bg-ocean-500/10 hover:bg-ocean-500/20 text-ocean-400 border border-ocean-400/20 py-1.5 rounded-lg transition-colors"
                >
                  View →
                </Link>
                <PermissionGate permission="createAuction">
                  <Link
                    href={`/auctions/new?tournamentId=${t.id}`}
                    className="flex-1 text-center text-xs bg-gold/10 hover:bg-gold/20 text-yellow-400 border border-yellow-400/20 py-1.5 rounded-lg transition-colors"
                  >
                    🔨 Auction
                  </Link>
                </PermissionGate>
                <PermissionGate permission="createTournament">
                  <button
                    onClick={() => { if (confirm('Delete this tournament?')) deleteMutation.mutate(t.id); }}
                    className="text-xs bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-400/20 px-3 py-1.5 rounded-lg transition-colors"
                  >
                    Delete
                  </button>
                </PermissionGate>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
