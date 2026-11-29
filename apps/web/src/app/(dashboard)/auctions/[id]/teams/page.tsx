'use client';

import { use, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import Link from 'next/link';

const TEAM_COLORS = ['#1E3A8A','#DC2626','#D97706','#7C3AED','#059669','#DB2777','#0891B2','#65A30D'];

export default function AuctionTeamsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', shortName: '', color: TEAM_COLORS[0] });

  const { data: auction } = useQuery({
    queryKey: ['auction', id],
    queryFn: () => api.get(`/auctions/${id}`).then(r => r.data.data),
  });

  const { data: teams = [], isLoading } = useQuery({
    queryKey: ['teams', id],
    queryFn: () => api.get(`/teams?auctionId=${id}`).then(r => r.data.data),
  });

  const addMutation = useMutation({
    mutationFn: (data: any) => api.post('/teams', data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['teams', id] }); setShowAdd(false); setForm({ name: '', shortName: '', color: TEAM_COLORS[0] }); },
  });

  const deleteMutation = useMutation({
    mutationFn: (tid: string) => api.delete(`/teams/${tid}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['teams', id] }),
  });

  const settings = auction?.settings as any;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link href={`/auctions/${id}`} className="text-white/40 hover:text-white text-sm">← {auction?.name ?? 'Auction'}</Link>
          <h1 className="text-2xl font-black text-white mt-1">Teams</h1>
          <p className="text-white/40 text-sm">{teams.length} teams · Purse: {settings?.currencyUnit}{(settings?.purseTotal ?? 0).toLocaleString()} each</p>
        </div>
        <button onClick={() => setShowAdd(!showAdd)}
          className="bg-ocean-500 hover:bg-ocean-400 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors">
          + Add Team
        </button>
      </div>

      {/* Add form */}
      {showAdd && (
        <div className="bg-white/5 border border-ocean-500/30 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white">Add New Team</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-ocean-200 mb-1">Team Name *</label>
              <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                placeholder="Mumbai Mavericks"
                className="w-full bg-white/5 border border-white/20 text-white placeholder:text-white/30 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-ocean-500" />
            </div>
            <div>
              <label className="block text-xs text-ocean-200 mb-1">Short Name</label>
              <input value={form.shortName} onChange={e => setForm({ ...form, shortName: e.target.value.toUpperCase().slice(0, 5) })}
                placeholder="MM" maxLength={5}
                className="w-full bg-white/5 border border-white/20 text-white placeholder:text-white/30 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-ocean-500" />
            </div>
            <div>
              <label className="block text-xs text-ocean-200 mb-1">Team Color</label>
              <div className="flex gap-2 flex-wrap">
                {TEAM_COLORS.map(c => (
                  <button key={c} type="button" onClick={() => setForm({ ...form, color: c })}
                    className={`w-7 h-7 rounded-full border-2 transition-all ${form.color === c ? 'border-white scale-110' : 'border-transparent'}`}
                    style={{ backgroundColor: c }} />
                ))}
              </div>
            </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => addMutation.mutate({ ...form, auctionId: id, tournamentId: auction?.tournamentId, purseTotal: settings?.purseTotal ?? 0 })}
              disabled={!form.name || addMutation.isPending}
              className="bg-ocean-500 hover:bg-ocean-400 disabled:opacity-50 text-white text-sm font-semibold px-5 py-2 rounded-lg transition-colors">
              {addMutation.isPending ? 'Adding...' : 'Add Team'}
            </button>
            <button onClick={() => setShowAdd(false)} className="text-white/40 hover:text-white text-sm px-4 py-2 transition-colors">Cancel</button>
          </div>
        </div>
      )}

      {/* Teams grid */}
      {isLoading ? (
        <div className="text-white/40 text-sm">Loading...</div>
      ) : teams.length === 0 ? (
        <div className="text-center py-16 border border-white/5 rounded-2xl">
          <div className="text-5xl mb-3">🛡</div>
          <p className="text-white/40 text-sm">No teams yet. Add your first team above.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {teams.map((t: any) => {
            const pct = t.purseTotal > 0 ? (t.purseRemaining / t.purseTotal) * 100 : 0;
            return (
              <div key={t.id} className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
                {/* Color bar */}
                <div className="h-1.5" style={{ backgroundColor: t.color ?? '#01AAF0' }} />
                <div className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-bold text-white">{t.name}</h3>
                      {t.shortName && <p className="text-xs text-white/40">{t.shortName}</p>}
                    </div>
                    <span className="text-xs bg-white/5 text-white/40 px-2 py-0.5 rounded">{t.playerCount} players</span>
                  </div>

                  {/* Purse bar */}
                  <div className="mb-3">
                    <div className="flex justify-between text-xs text-white/50 mb-1">
                      <span>Purse remaining</span>
                      <span className="font-semibold text-white">{settings?.currencyUnit}{t.purseRemaining.toLocaleString()}</span>
                    </div>
                    <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: pct > 50 ? '#22c55e' : pct > 25 ? '#eab308' : '#ef4444' }} />
                    </div>
                    <p className="text-xs text-white/30 mt-1">Spent: {settings?.currencyUnit}{t.purseSpent.toLocaleString()}</p>
                  </div>

                  {/* Players */}
                  {t.soldPlayers?.length > 0 && (
                    <div className="border-t border-white/10 pt-3 mt-3">
                      <p className="text-xs text-white/40 mb-2">Squad</p>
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

                  <div className="flex justify-end mt-3">
                    <button onClick={() => { if (confirm(`Delete ${t.name}?`)) deleteMutation.mutate(t.id); }}
                      className="text-xs text-red-400/40 hover:text-red-400 transition-colors">Delete</button>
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
