'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';
import Link from 'next/link';

const COLORS = ['#1E3A8A','#DC2626','#D97706','#7C3AED','#059669','#DB2777','#0891B2','#65A30D'];

export default function MyTeamPage() {
  const { user } = useAuthStore();
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: '', shortName: '', color: COLORS[0], tournamentId: '' });

  const { data: myTeams = [], isLoading } = useQuery({
    queryKey: ['my-teams', user?.id],
    queryFn: () => api.get(`/teams?ownerId=${user?.id}`).then(r => r.data.data),
    enabled: !!user,
  });

  const { data: tourData } = useQuery({
    queryKey: ['tournaments-open'],
    queryFn: () => api.get('/tournaments?status=REGISTRATION_OPEN').then(r => r.data.data),
  });

  const openTournaments = tourData?.tournaments ?? [];

  const createMutation = useMutation({
    mutationFn: (data: any) => api.post('/teams', { ...data, ownerId: user?.id }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['my-teams'] }); setShowCreate(false); },
  });

  const inputCls = "w-full bg-white/5 border border-white/20 text-white placeholder:text-white/30 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-ocean-500";
  const selectCls = "w-full bg-slate-800 border border-white/20 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-ocean-500";

  return (
    <div className="p-6 space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white">My Team</h1>
          <p className="text-white/50 text-sm">Manage your team and register for tournaments</p>
        </div>
        <button onClick={() => setShowCreate(v => !v)}
          className="bg-ocean-500 hover:bg-ocean-400 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors">
          + Create Team
        </button>
      </div>

      {/* Create form */}
      {showCreate && (
        <div className="bg-white/5 border border-ocean-500/30 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white">Create New Team</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-ocean-200 mb-1">Team Name *</label>
              <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                placeholder="Mumbai Mavericks" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs text-ocean-200 mb-1">Short Name</label>
              <input value={form.shortName} onChange={e => setForm({ ...form, shortName: e.target.value.toUpperCase().slice(0, 5) })}
                placeholder="MM" className={inputCls} />
            </div>
          </div>
          <div>
            <label className="block text-xs text-ocean-200 mb-1">Tournament *</label>
            <select value={form.tournamentId} onChange={e => setForm({ ...form, tournamentId: e.target.value })} className={selectCls}>
              <option value="">Select tournament…</option>
              {(openTournaments as any[]).map((t: any) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-ocean-200 mb-2">Team Color</label>
            <div className="flex gap-2 flex-wrap">
              {COLORS.map(c => (
                <button key={c} type="button" onClick={() => setForm({ ...form, color: c })}
                  className={`w-8 h-8 rounded-full border-2 transition-all ${form.color === c ? 'border-white scale-110' : 'border-transparent opacity-70'}`}
                  style={{ backgroundColor: c }} />
              ))}
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={() => createMutation.mutate(form)} disabled={!form.name || !form.tournamentId || createMutation.isPending}
              className="bg-ocean-500 hover:bg-ocean-400 disabled:opacity-50 text-white text-sm font-semibold px-5 py-2 rounded-lg transition-colors">
              {createMutation.isPending ? 'Creating…' : 'Create Team'}
            </button>
            <button onClick={() => setShowCreate(false)} className="text-white/40 hover:text-white text-sm px-4 py-2 transition-colors">Cancel</button>
          </div>
        </div>
      )}

      {/* Teams */}
      {isLoading ? (
        <div className="text-white/40 text-sm">Loading…</div>
      ) : (myTeams as any[]).length === 0 ? (
        <div className="text-center py-16 border border-white/5 rounded-2xl">
          <div className="text-5xl mb-3">🛡</div>
          <p className="text-white/40 text-sm">No teams yet. Create one above and register for a tournament.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {(myTeams as any[]).map((t: any) => (
            <div key={t.id} className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
              <div className="h-1.5" style={{ backgroundColor: t.color ?? '#01AAF0' }} />
              <div className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-white text-lg">{t.name}</h3>
                    {t.shortName && <p className="text-xs text-white/40">{t.shortName}</p>}
                  </div>
                  <span className="text-sm text-white/40">{t.playerCount} players</span>
                </div>
                {t.soldPlayers?.length > 0 && (
                  <div>
                    <p className="text-xs text-white/40 mb-2">Squad</p>
                    <div className="flex flex-wrap gap-1.5">
                      {t.soldPlayers.map((sp: any) => (
                        <span key={sp.id} className="text-xs bg-white/5 text-white/60 px-2 py-0.5 rounded">
                          {sp.player?.name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                <div className="flex gap-3 pt-1">
                  <Link href="/scout" className="text-xs text-ocean-400 hover:text-ocean-300 transition-colors">
                    🔍 Scout Players →
                  </Link>
                  <Link href="/tournaments" className="text-xs text-ocean-400 hover:text-ocean-300 transition-colors">
                    🏆 Browse Tournaments →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
