'use client';

import { use } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import Link from 'next/link';

export default function AuctionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();

  const { data: auction, isLoading } = useQuery({
    queryKey: ['auction', id],
    queryFn: () => api.get(`/auctions/${id}`).then(r => r.data.data),
  });

  const statusMutation = useMutation({
    mutationFn: (status: string) => api.patch(`/auctions/${id}/status`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['auction', id] }),
  });

  const modeMutation = useMutation({
    mutationFn: (mode: string) => api.patch(`/auctions/${id}/mode`, { mode }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['auction', id] }),
  });

  if (isLoading) return <div className="p-6 text-white/40">Loading auction...</div>;
  if (!auction) return <div className="p-6 text-red-400">Auction not found</div>;

  const settings = auction.settings as any;
  const isActive = auction.status === 'ACTIVE' || auction.status === 'PAUSED';

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link href="/auctions" className="text-white/40 hover:text-white text-sm">← Auctions</Link>
          </div>
          <h1 className="text-2xl font-black text-white">{auction.name}</h1>
          <p className="text-white/40 text-sm">{auction.tournament?.name} · {auction.sport}</p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {/* Mode toggle */}
          <button
            onClick={() => modeMutation.mutate(auction.mode === 'TRIAL' ? 'LIVE' : 'TRIAL')}
            disabled={isActive}
            className={`text-xs font-semibold px-3 py-1.5 rounded-full border transition-colors disabled:opacity-40 ${
              auction.mode === 'LIVE'
                ? 'bg-green-500/10 border-green-500/30 text-green-400'
                : 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400'
            }`}
          >
            {auction.mode === 'LIVE' ? '✅ LIVE' : '⚠️ TRIAL'} — click to switch
          </button>

          {/* Status control */}
          {auction.status === 'DRAFT' || auction.status === 'SCHEDULED' ? (
            <button onClick={() => statusMutation.mutate('ACTIVE')}
              className="bg-green-600 hover:bg-green-500 text-white text-sm font-bold px-4 py-2 rounded-lg transition-colors">
              ▶ Start Auction
            </button>
          ) : auction.status === 'ACTIVE' ? (
            <button onClick={() => statusMutation.mutate('PAUSED')}
              className="bg-yellow-600 hover:bg-yellow-500 text-white text-sm font-bold px-4 py-2 rounded-lg transition-colors">
              ⏸ Pause
            </button>
          ) : auction.status === 'PAUSED' ? (
            <button onClick={() => statusMutation.mutate('ACTIVE')}
              className="bg-green-600 hover:bg-green-500 text-white text-sm font-bold px-4 py-2 rounded-lg transition-colors">
              ▶ Resume
            </button>
          ) : null}
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: 'Status', value: auction.status },
          { label: 'Players', value: auction._count?.players ?? 0 },
          { label: 'Teams', value: auction._count?.teams ?? 0 },
          { label: 'Bids', value: auction._count?.bids ?? 0 },
          { label: 'Public Code', value: auction.publicCode },
        ].map(s => (
          <div key={s.label} className="bg-white/5 border border-white/10 rounded-xl p-3 text-center">
            <p className="text-xs text-white/40 mb-1">{s.label}</p>
            <p className="text-sm font-bold text-white truncate">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Link href={`/auctions/${id}/players`}
          className="bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl p-4 text-center transition-colors">
          <div className="text-2xl mb-1">👤</div>
          <p className="text-sm font-semibold text-white">Players</p>
          <p className="text-xs text-white/40">{auction._count?.players ?? 0} registered</p>
        </Link>
        <Link href={`/auctions/${id}/teams`}
          className="bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl p-4 text-center transition-colors">
          <div className="text-2xl mb-1">🛡</div>
          <p className="text-sm font-semibold text-white">Teams</p>
          <p className="text-xs text-white/40">{auction._count?.teams ?? 0} teams</p>
        </Link>
        <Link href={`/auctions/${id}/queue`}
          className="bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl p-4 text-center transition-colors">
          <div className="text-2xl mb-1">📋</div>
          <p className="text-sm font-semibold text-white">Queue</p>
          <p className="text-xs text-white/40">Player order</p>
        </Link>
        <Link href={`/auction/${id}`} target="_blank"
          className="bg-gold/10 hover:bg-gold/20 border border-yellow-400/20 rounded-xl p-4 text-center transition-colors">
          <div className="text-2xl mb-1">🔨</div>
          <p className="text-sm font-semibold text-yellow-400">Go Live</p>
          <p className="text-xs text-yellow-400/60">Open auction room</p>
        </Link>
        <Link href={`/live/${auction.publicCode}`} target="_blank"
          className="bg-ocean-500/10 hover:bg-ocean-500/20 border border-ocean-400/20 rounded-xl p-4 text-center transition-colors">
          <div className="text-2xl mb-1">📺</div>
          <p className="text-sm font-semibold text-ocean-400">Spectator Link</p>
          <p className="text-xs text-ocean-400/60">Public view</p>
        </Link>
      </div>

      {/* Settings summary */}
      <div className="bg-white/5 border border-white/10 rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-bold text-white">Auction Settings</h2>
          <Link href={`/auctions/${id}/settings`}
            className="text-xs text-ocean-400 hover:text-ocean-300 transition-colors">
            Edit Settings →
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          {[
            ['Purse / Team', `${settings?.currencyUnit}${(settings?.purseTotal ?? 0).toLocaleString()}`],
            ['Base Bid', `${settings?.currencyUnit}${(settings?.baseBid ?? 0).toLocaleString()}`],
            ['Bid Increment', `${settings?.currencyUnit}${(settings?.bidIncrement ?? 0).toLocaleString()}`],
            ['Timer', `${settings?.bidTimerSeconds ?? 30}s`],
            ['Min Players', settings?.minPlayersPerTeam ?? '—'],
            ['Max Players', settings?.maxPlayersPerTeam ?? '—'],
            ['Selection', settings?.playerSelectionMethod ?? '—'],
            ['Re-auction Rounds', settings?.unsoldRounds ?? 0],
          ].map(([k, v]) => (
            <div key={k as string}>
              <p className="text-xs text-white/40">{k}</p>
              <p className="font-semibold text-white">{v}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Categories */}
      <div className="bg-white/5 border border-white/10 rounded-xl p-5">
        <h2 className="text-sm font-bold text-white mb-4">Player Categories</h2>
        <div className="flex flex-wrap gap-2">
          {auction.categories?.map((c: any) => (
            <div key={c.id} className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-2">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: c.color }} />
              <span className="text-sm font-semibold text-white">{c.name}</span>
              <span className="text-xs text-white/40">Base: {settings?.currencyUnit}{c.baseBid.toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
