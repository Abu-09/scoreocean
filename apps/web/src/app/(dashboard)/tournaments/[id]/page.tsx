'use client';

import { use, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import Link from 'next/link';

const STATUS_TRANSITIONS: Record<string, { label: string; next: string; color: string }[]> = {
  DRAFT:               [{ label: 'Open Registration', next: 'REGISTRATION_OPEN',   color: 'bg-ocean-600' }],
  REGISTRATION_OPEN:   [{ label: 'Close Registration', next: 'REGISTRATION_CLOSED', color: 'bg-yellow-600' }],
  REGISTRATION_CLOSED: [{ label: 'Start Tournament',   next: 'ACTIVE',              color: 'bg-green-600' }],
  ACTIVE:              [{ label: 'Complete',            next: 'COMPLETED',           color: 'bg-purple-600' }],
  COMPLETED:           [],
  CANCELLED:           [],
};

const STATUS_BADGE: Record<string, string> = {
  DRAFT:               'bg-white/5 text-white/40',
  REGISTRATION_OPEN:   'bg-ocean-500/10 text-ocean-400',
  REGISTRATION_CLOSED: 'bg-yellow-500/10 text-yellow-400',
  ACTIVE:              'bg-green-500/10 text-green-400',
  COMPLETED:           'bg-purple-500/10 text-purple-400',
  CANCELLED:           'bg-red-500/10 text-red-400',
};

export default function TournamentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState<'overview' | 'teams' | 'auctions' | 'matches'>('overview');

  const { data: tournament, isLoading } = useQuery({
    queryKey: ['tournament', id],
    queryFn: () => api.get(`/tournaments/${id}`).then(r => r.data.data),
  });

  const statusMutation = useMutation({
    mutationFn: (status: string) => api.patch(`/tournaments/${id}`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tournament', id] }),
  });

  if (isLoading) return <div className="p-6 text-white/40">Loading…</div>;
  if (!tournament) return <div className="p-6 text-red-400">Tournament not found</div>;

  const transitions = STATUS_TRANSITIONS[tournament.status] ?? [];

  return (
    <div className="p-6 space-y-6">
      {/* Breadcrumb + header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2 mb-1 text-sm">
            <Link href="/tournaments" className="text-white/40 hover:text-white">← Tournaments</Link>
          </div>
          <h1 className="text-2xl font-black text-white">{tournament.name}</h1>
          <p className="text-white/40 text-sm mt-0.5">
            {tournament.sport} · {tournament.format?.replace('_', ' + ')}
            {tournament.city ? ` · ${tournament.city}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <span className={`text-xs font-semibold px-3 py-1.5 rounded-full ${STATUS_BADGE[tournament.status] ?? ''}`}>
            {tournament.status?.replace('_', ' ')}
          </span>
          {transitions.map(t => (
            <button
              key={t.next}
              onClick={() => statusMutation.mutate(t.next)}
              disabled={statusMutation.isPending}
              className={`${t.color} hover:opacity-90 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors`}
            >
              {t.label}
            </button>
          ))}
          <Link
            href={`/auctions/new?tournamentId=${id}`}
            className="bg-gold/80 hover:bg-gold text-black text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
          >
            🔨 New Auction
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: 'Sport',    value: tournament.sport },
          { label: 'Format',   value: tournament.format?.replace('_', '+') },
          { label: 'Teams',    value: tournament.teams?.length ?? 0 },
          { label: 'Auctions', value: tournament.auctions?.length ?? 0 },
          { label: 'Matches',  value: tournament._count?.matches ?? 0 },
        ].map(s => (
          <div key={s.label} className="bg-white/5 border border-white/10 rounded-xl p-3 text-center">
            <p className="text-xs text-white/40 mb-1">{s.label}</p>
            <p className="text-sm font-bold text-white truncate">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-white/5 p-1 rounded-xl w-fit">
        {(['overview', 'teams', 'auctions', 'matches'] as const).map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-colors ${
              activeTab === tab ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white'
            }`}>
            {tab}
          </button>
        ))}
      </div>

      {/* Overview tab */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white/5 border border-white/10 rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-bold text-white">Tournament Details</h2>
            {[
              ['Venue',       tournament.venue],
              ['City / State', [tournament.city, tournament.state].filter(Boolean).join(', ')],
              ['Start Date',  tournament.startDate ? new Date(tournament.startDate).toLocaleDateString() : '—'],
              ['End Date',    tournament.endDate ? new Date(tournament.endDate).toLocaleDateString() : '—'],
              ['Reg. Deadline', tournament.registrationDeadline ? new Date(tournament.registrationDeadline).toLocaleDateString() : '—'],
              ['Max Teams',   tournament.maxTeams ?? 'Unlimited'],
              ['Reg. Fee',    `${tournament.currencyUnit ?? '₹'}${(tournament.registrationFee ?? 0).toLocaleString()}`],
              ['Prize Pool',  `${tournament.currencyUnit ?? '₹'}${(tournament.prizePool ?? 0).toLocaleString()}`],
            ].map(([k, v]) => v ? (
              <div key={k as string} className="flex justify-between text-sm border-b border-white/5 pb-2 last:border-0">
                <span className="text-white/40">{k}</span>
                <span className="text-white font-medium">{v}</span>
              </div>
            ) : null)}
          </div>

          {tournament.description && (
            <div className="bg-white/5 border border-white/10 rounded-xl p-5">
              <h2 className="text-sm font-bold text-white mb-3">About</h2>
              <p className="text-sm text-white/60 leading-relaxed">{tournament.description}</p>
            </div>
          )}
        </div>
      )}

      {/* Teams tab */}
      {activeTab === 'teams' && (
        <div className="space-y-3">
          {tournament.teams?.length === 0 ? (
            <div className="text-center py-12 border border-white/5 rounded-xl">
              <p className="text-white/40 text-sm">No teams registered yet</p>
            </div>
          ) : (
            tournament.teams?.map((t: any) => (
              <div key={t.id} className="flex items-center gap-4 bg-white/5 border border-white/10 rounded-xl px-5 py-3">
                <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-white text-sm"
                  style={{ backgroundColor: t.color ?? '#01AAF0' }}>
                  {(t.shortName || t.name)[0]}
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-white text-sm">{t.name}</p>
                  {t.shortName && <p className="text-xs text-white/40">{t.shortName}</p>}
                </div>
                <span className="text-xs text-white/40">{t.playerCount} players</span>
              </div>
            ))
          )}
        </div>
      )}

      {/* Auctions tab */}
      {activeTab === 'auctions' && (
        <div className="space-y-3">
          {tournament.auctions?.length === 0 ? (
            <div className="text-center py-12 border border-white/5 rounded-xl">
              <p className="text-white/40 text-sm mb-3">No auctions yet</p>
              <Link href={`/auctions/new?tournamentId=${id}`}
                className="text-ocean-400 hover:underline text-sm">
                Create first auction →
              </Link>
            </div>
          ) : (
            tournament.auctions?.map((a: any) => (
              <div key={a.id} className="flex items-center justify-between bg-white/5 border border-white/10 rounded-xl px-5 py-3">
                <div>
                  <p className="font-semibold text-white text-sm">{a.name}</p>
                  <p className="text-xs text-white/40">{a.publicCode}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                    a.mode === 'LIVE' ? 'bg-green-500/10 text-green-400' : 'bg-yellow-500/10 text-yellow-400'
                  }`}>{a.mode}</span>
                  <span className="text-xs text-white/40">{a.status}</span>
                  <Link href={`/auctions/${a.id}`}
                    className="text-xs text-ocean-400 hover:text-ocean-300 transition-colors">
                    Manage →
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Matches tab */}
      {activeTab === 'matches' && (
        <div className="text-center py-12 border border-white/5 rounded-xl">
          <div className="text-4xl mb-3">📅</div>
          <p className="text-white/40 text-sm">Fixture generation coming in Phase 2</p>
          <p className="text-white/20 text-xs mt-1">Auto-schedule matches for {tournament.format?.replace('_', ' + ')} format</p>
        </div>
      )}
    </div>
  );
}
