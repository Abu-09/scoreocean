'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import Link from 'next/link';
import { SPORTS, SPORT_ROLES } from '@scoreocean/shared';

const STATUS_STYLES: Record<string, string> = {
  AVAILABLE:  'bg-green-500/10 text-green-400',
  IN_AUCTION: 'bg-yellow-500/10 text-yellow-400',
  SOLD:       'bg-purple-500/10 text-purple-400',
  UNSOLD:     'bg-red-500/10 text-red-400',
  WITHDRAWN:  'bg-white/5 text-white/30',
};

export default function PlayersPage() {
  const qc = useQueryClient();

  // Filters
  const [auctionId, setAuctionId]     = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [search, setSearch]           = useState('');

  // Add player panel
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: '', sport: 'Cricket', role: '', country: 'India',
    isOverseas: false, baseBid: '', categoryId: '', age: '', jerseyNumber: '',
  });

  const { data: auctions = [] } = useQuery({
    queryKey: ['auctions'],
    queryFn: () => api.get('/auctions').then(r => r.data.data),
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['categories', auctionId],
    queryFn: () => api.get(`/categories?auctionId=${auctionId}`).then(r => r.data.data),
    enabled: !!auctionId,
  });

  const { data: players = [], isLoading } = useQuery({
    queryKey: ['players', auctionId, filterStatus, search],
    queryFn: () => {
      const params = new URLSearchParams();
      if (auctionId)     params.set('auctionId', auctionId);
      if (filterStatus)  params.set('status', filterStatus);
      if (search)        params.set('search', search);
      return api.get(`/players?${params}`).then(r => r.data.data);
    },
    enabled: !!auctionId,
  });

  const addMutation = useMutation({
    mutationFn: (data: any) => api.post('/players', { ...data, auctionId }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['players'] });
      setShowAdd(false);
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/players/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['players'] }),
  });

  function resetForm() {
    setForm({ name: '', sport: 'Cricket', role: '', country: 'India', isOverseas: false, baseBid: '', categoryId: '', age: '', jerseyNumber: '' });
  }

  function submitAdd() {
    if (!form.name || !auctionId) return;
    addMutation.mutate({
      name: form.name,
      sport: form.sport,
      role: form.role || undefined,
      country: form.country,
      isOverseas: form.isOverseas,
      baseBid: form.baseBid ? Number(form.baseBid) : undefined,
      categoryId: form.categoryId || undefined,
      age: form.age ? Number(form.age) : undefined,
      jerseyNumber: form.jerseyNumber ? Number(form.jerseyNumber) : undefined,
    });
  }

  const roles = SPORT_ROLES[form.sport] ?? [];
  const inputCls = "w-full bg-white/5 border border-white/20 text-white placeholder:text-white/30 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-ocean-500";
  const selectCls = "w-full bg-slate-800 border border-white/20 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-ocean-500";

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white">Players</h1>
          <p className="text-white/50 text-sm">Register and manage auction players</p>
        </div>
        <button
          onClick={() => setShowAdd(v => !v)}
          disabled={!auctionId}
          title={!auctionId ? 'Select an auction first' : ''}
          className="bg-ocean-500 hover:bg-ocean-400 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
        >
          + Add Player
        </button>
      </div>

      {/* Auction selector + search row */}
      <div className="flex flex-wrap gap-3 items-center">
        <select
          value={auctionId}
          onChange={e => { setAuctionId(e.target.value); setShowAdd(false); }}
          className="bg-slate-800 border border-white/20 text-white rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-ocean-500"
        >
          <option value="">Select auction…</option>
          {auctions.map((a: any) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>

        {auctionId && (
          <>
            <input
              type="text"
              placeholder="Search by name…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="bg-white/5 border border-white/20 text-white placeholder:text-white/30 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-ocean-500 w-48"
            />
            <Link
              href={`/auctions/${auctionId}/players`}
              className="text-xs text-ocean-400 hover:text-ocean-300 border border-ocean-400/20 hover:border-ocean-400/40 px-3 py-2 rounded-lg transition-colors"
            >
              Full Manage →
            </Link>
          </>
        )}
      </div>

      {/* ── Inline Add Form ───────────────────────────────────────────────── */}
      {showAdd && auctionId && (
        <div className="bg-white/5 border border-ocean-500/30 rounded-xl p-5 space-y-4 animate-slide-up">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <span>➕ New Player</span>
            <span className="text-xs text-ocean-300 font-normal">
              {auctions.find((a: any) => a.id === auctionId)?.name}
            </span>
          </h3>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="md:col-span-2">
              <label className="block text-xs text-ocean-200 mb-1">Name *</label>
              <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                placeholder="Virat Kohli" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs text-ocean-200 mb-1">Sport</label>
              <select value={form.sport} onChange={e => setForm({ ...form, sport: e.target.value, role: '' })} className={selectCls}>
                {SPORTS.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-ocean-200 mb-1">Role / Position</label>
              <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} className={selectCls}>
                <option value="">Select…</option>
                {roles.map((r: string) => <option key={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-ocean-200 mb-1">Category</label>
              <select value={form.categoryId} onChange={e => setForm({ ...form, categoryId: e.target.value })} className={selectCls}>
                <option value="">Default</option>
                {categories.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-ocean-200 mb-1">Country</label>
              <input value={form.country} onChange={e => setForm({ ...form, country: e.target.value })}
                placeholder="India" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs text-ocean-200 mb-1">Age</label>
              <input type="number" value={form.age} onChange={e => setForm({ ...form, age: e.target.value })}
                placeholder="25" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs text-ocean-200 mb-1">Jersey #</label>
              <input type="number" value={form.jerseyNumber} onChange={e => setForm({ ...form, jerseyNumber: e.target.value })}
                placeholder="18" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs text-ocean-200 mb-1">Base Bid Override</label>
              <input type="number" value={form.baseBid} onChange={e => setForm({ ...form, baseBid: e.target.value })}
                placeholder="Inherit from category" className={inputCls} />
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.isOverseas} onChange={e => setForm({ ...form, isOverseas: e.target.checked })}
              className="w-4 h-4 accent-ocean-500" />
            <span className="text-sm text-white/70">Overseas player 🌍</span>
          </label>

          <div className="flex gap-3">
            <button
              onClick={submitAdd}
              disabled={!form.name || addMutation.isPending}
              className="bg-ocean-500 hover:bg-ocean-400 disabled:opacity-50 text-white text-sm font-semibold px-5 py-2 rounded-lg transition-colors"
            >
              {addMutation.isPending ? 'Adding…' : 'Add Player'}
            </button>
            <button onClick={() => { setShowAdd(false); resetForm(); }}
              className="text-white/40 hover:text-white text-sm px-4 py-2 transition-colors">
              Cancel
            </button>
          </div>
          {addMutation.isError && (
            <p className="text-xs text-red-400">{(addMutation.error as any)?.response?.data?.error?.message ?? 'Failed to add player'}</p>
          )}
        </div>
      )}

      {/* Status filter pills */}
      {auctionId && (
        <div className="flex gap-2 flex-wrap">
          {['', 'AVAILABLE', 'IN_AUCTION', 'SOLD', 'UNSOLD'].map(s => (
            <button key={s} onClick={() => setFilterStatus(s)}
              className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                filterStatus === s
                  ? 'bg-ocean-500/20 border-ocean-500/50 text-ocean-300'
                  : 'bg-white/5 border-white/10 text-white/50 hover:border-white/30'
              }`}>
              {s || 'All'}
            </button>
          ))}
          <span className="text-xs text-white/30 self-center ml-auto">{players.length} players</span>
        </div>
      )}

      {/* Players table / empty states */}
      {!auctionId ? (
        <div className="text-center py-20 border border-white/5 rounded-2xl">
          <div className="text-5xl mb-4">👤</div>
          <p className="text-white/40 text-sm">Select an auction above to view and add players</p>
          <p className="text-white/20 text-xs mt-2">Players are registered per-auction</p>
        </div>
      ) : isLoading ? (
        <div className="text-white/40 text-sm">Loading…</div>
      ) : players.length === 0 ? (
        <div className="text-center py-16 border border-white/5 rounded-2xl">
          <div className="text-4xl mb-3">🏏</div>
          <p className="text-white/40 text-sm">No players found</p>
          <button onClick={() => setShowAdd(true)} className="text-ocean-400 hover:underline text-sm mt-2">
            Add the first player →
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full text-sm">
            <thead className="bg-white/5">
              <tr className="text-left text-xs text-white/40">
                <th className="px-4 py-3 font-medium">Player</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Base Bid</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Sold To</th>
                <th className="px-4 py-3 font-medium w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {players.map((p: any) => (
                <tr key={p.id} className="hover:bg-white/[0.03] transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-sm font-bold text-white/50 shrink-0">
                        {p.name[0]}
                      </div>
                      <div>
                        <p className="font-semibold text-white leading-tight">{p.name}</p>
                        <p className="text-xs text-white/40">
                          {p.country}{p.isOverseas ? ' 🌍' : ''}
                          {p.age ? ` · ${p.age}y` : ''}
                          {p.jerseyNumber ? ` · #${p.jerseyNumber}` : ''}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-white/60 text-sm">{p.role ?? '—'}</td>
                  <td className="px-4 py-3">
                    {p.category ? (
                      <span className="text-xs px-2 py-0.5 rounded-full font-semibold"
                        style={{ backgroundColor: `${p.category.color}22`, color: p.category.color }}>
                        {p.category.name}
                      </span>
                    ) : <span className="text-white/30 text-xs">—</span>}
                  </td>
                  <td className="px-4 py-3 text-white/60 text-sm font-mono">
                    {(p.baseBid ?? p.category?.baseBid) != null
                      ? `₹${(p.baseBid ?? p.category?.baseBid).toLocaleString()}`
                      : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${STATUS_STYLES[p.status] ?? 'bg-white/5 text-white/40'}`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-white/50 text-xs">
                    {p.soldRecord
                      ? <span className="text-purple-400">{p.soldRecord.team?.name} · ₹{p.soldRecord.soldAmount.toLocaleString()}</span>
                      : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => { if (confirm(`Remove ${p.name}?`)) deleteMutation.mutate(p.id); }}
                      className="text-white/20 hover:text-red-400 transition-colors text-xs"
                    >✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
