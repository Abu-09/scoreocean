'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import Link from 'next/link';

const TEAM_COLORS = [
  '#1E3A8A','#DC2626','#D97706','#7C3AED',
  '#059669','#DB2777','#0891B2','#65A30D',
  '#EA580C','#7E22CE','#0F766E','#B45309',
];

export default function TeamsPage() {
  const qc = useQueryClient();

  const [auctionId, setAuctionId] = useState('');
  const [showAdd, setShowAdd]     = useState(false);
  const [form, setForm]           = useState({
    name: '', shortName: '', color: TEAM_COLORS[0],
  });

  const { data: auctions = [] } = useQuery({
    queryKey: ['auctions'],
    queryFn: () => api.get('/auctions').then(r => r.data.data),
  });

  const { data: teams = [], isLoading } = useQuery({
    queryKey: ['teams', auctionId],
    queryFn: () => api.get(`/teams?auctionId=${auctionId}`).then(r => r.data.data),
    enabled: !!auctionId,
  });

  const selectedAuction = (auctions as any[]).find((a: any) => a.id === auctionId);
  const settings = selectedAuction?.settings as any;

  const addMutation = useMutation({
    mutationFn: (data: any) => api.post('/teams', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['teams', auctionId] });
      setShowAdd(false);
      setForm({ name: '', shortName: '', color: TEAM_COLORS[0] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/teams/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['teams', auctionId] }),
  });

  function submitAdd() {
    if (!form.name || !auctionId || !selectedAuction) return;
    addMutation.mutate({
      auctionId,
      tournamentId: selectedAuction.tournamentId,
      name: form.name,
      shortName: form.shortName || undefined,
      color: form.color,
      purseTotal: settings?.purseTotal ?? 0,
    });
  }

  const inputCls = "w-full bg-white/5 border border-white/20 text-white placeholder:text-white/30 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-ocean-500";

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white">Teams</h1>
          <p className="text-white/50 text-sm">Manage teams and their squads</p>
        </div>
        <button
          onClick={() => setShowAdd(v => !v)}
          disabled={!auctionId}
          title={!auctionId ? 'Select an auction first' : ''}
          className="bg-ocean-500 hover:bg-ocean-400 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
        >
          + Add Team
        </button>
      </div>

      {/* Auction selector */}
      <div className="flex gap-3 flex-wrap items-center">
        <select
          value={auctionId}
          onChange={e => { setAuctionId(e.target.value); setShowAdd(false); }}
          className="bg-slate-800 border border-white/20 text-white rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-ocean-500"
        >
          <option value="">Select auction…</option>
          {(auctions as any[]).map((a: any) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>

        {auctionId && (
          <Link
            href={`/auctions/${auctionId}/teams`}
            className="text-xs text-ocean-400 hover:text-ocean-300 border border-ocean-400/20 hover:border-ocean-400/40 px-3 py-2 rounded-lg transition-colors"
          >
            Full Manage →
          </Link>
        )}

        {auctionId && settings && (
          <span className="text-xs text-white/40">
            Purse per team: {settings.currencyUnit}{settings.purseTotal?.toLocaleString()}
          </span>
        )}
      </div>

      {/* ── Inline Add Form ── */}
      {showAdd && auctionId && (
        <div className="bg-white/5 border border-ocean-500/30 rounded-xl p-5 space-y-4 animate-slide-up">
          <h3 className="text-sm font-bold text-white">➕ New Team</h3>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs text-ocean-200 mb-1">Team Name *</label>
              <input
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                placeholder="Mumbai Mavericks"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs text-ocean-200 mb-1">Short Name (max 5)</label>
              <input
                value={form.shortName}
                onChange={e => setForm({ ...form, shortName: e.target.value.toUpperCase().slice(0, 5) })}
                placeholder="MM"
                maxLength={5}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-ocean-200 mb-2">Team Color</label>
            <div className="flex gap-2 flex-wrap">
              {TEAM_COLORS.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setForm({ ...form, color: c })}
                  className={`w-8 h-8 rounded-full border-2 transition-all ${
                    form.color === c ? 'border-white scale-110' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={submitAdd}
              disabled={!form.name || addMutation.isPending}
              className="bg-ocean-500 hover:bg-ocean-400 disabled:opacity-50 text-white text-sm font-semibold px-5 py-2 rounded-lg transition-colors"
            >
              {addMutation.isPending ? 'Adding…' : 'Add Team'}
            </button>
            <button
              onClick={() => { setShowAdd(false); setForm({ name: '', shortName: '', color: TEAM_COLORS[0] }); }}
              className="text-white/40 hover:text-white text-sm px-4 py-2 transition-colors"
            >
              Cancel
            </button>
          </div>
          {addMutation.isError && (
            <p className="text-xs text-red-400">
              {(addMutation.error as any)?.response?.data?.error?.message ?? 'Failed to add team'}
            </p>
          )}
        </div>
      )}

      {/* Teams grid / empty states */}
      {!auctionId ? (
        <div className="text-center py-20 border border-white/5 rounded-2xl">
          <div className="text-5xl mb-4">🛡</div>
          <p className="text-white/40 text-sm">Select an auction above to view and add teams</p>
        </div>
      ) : isLoading ? (
        <div className="text-white/40 text-sm">Loading…</div>
      ) : teams.length === 0 ? (
        <div className="text-center py-16 border border-white/5 rounded-2xl">
          <div className="text-4xl mb-3">🛡</div>
          <p className="text-white/40 text-sm">No teams yet</p>
          <button onClick={() => setShowAdd(true)} className="text-ocean-400 hover:underline text-sm mt-2">
            Add the first team →
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {(teams as any[]).map((t: any) => {
            const pct = t.purseTotal > 0 ? (t.purseRemaining / t.purseTotal) * 100 : 0;
            const barColor = pct > 50 ? '#22c55e' : pct > 25 ? '#eab308' : '#ef4444';

            return (
              <div key={t.id} className="bg-white/5 border border-white/10 rounded-xl overflow-hidden hover:bg-white/[0.07] transition-colors">
                {/* Color header bar */}
                <div className="h-1.5" style={{ backgroundColor: t.color ?? '#01AAF0' }} />

                <div className="p-4 space-y-3">
                  {/* Name row */}
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-9 h-9 rounded-full flex items-center justify-center font-black text-sm text-white"
                        style={{ backgroundColor: t.color ?? '#01AAF0' }}>
                        {t.shortName ? t.shortName[0] : t.name[0]}
                      </div>
                      <div>
                        <p className="font-bold text-white leading-tight">{t.name}</p>
                        {t.shortName && <p className="text-xs text-white/40">{t.shortName}</p>}
                      </div>
                    </div>
                    <span className="text-xs bg-white/5 text-white/40 px-2 py-0.5 rounded-full shrink-0">
                      {t.playerCount} / {settings?.maxPlayersPerTeam ?? '—'} players
                    </span>
                  </div>

                  {/* Purse */}
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-white/40">Purse remaining</span>
                      <span className="font-semibold text-white">
                        {settings?.currencyUnit ?? '₹'}{t.purseRemaining.toLocaleString()}
                      </span>
                    </div>
                    <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, backgroundColor: barColor }} />
                    </div>
                    <p className="text-xs text-white/30 mt-0.5">
                      Spent: {settings?.currencyUnit ?? '₹'}{t.purseSpent.toLocaleString()}
                    </p>
                  </div>

                  {/* Squad preview */}
                  {t.soldPlayers?.length > 0 && (
                    <div className="border-t border-white/10 pt-3">
                      <p className="text-xs text-white/40 mb-1.5">Squad</p>
                      <div className="flex flex-wrap gap-1">
                        {t.soldPlayers.slice(0, 6).map((sp: any) => (
                          <span key={sp.id} className="text-xs bg-white/5 text-white/60 px-2 py-0.5 rounded">
                            {sp.player?.name}
                          </span>
                        ))}
                        {t.soldPlayers.length > 6 && (
                          <span className="text-xs text-white/30">+{t.soldPlayers.length - 6} more</span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex justify-between items-center pt-1">
                    <Link
                      href={`/auctions/${auctionId}/teams`}
                      className="text-xs text-ocean-400 hover:text-ocean-300 transition-colors"
                    >
                      Manage →
                    </Link>
                    <button
                      onClick={() => { if (confirm(`Delete ${t.name}?`)) deleteMutation.mutate(t.id); }}
                      className="text-xs text-white/20 hover:text-red-400 transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
