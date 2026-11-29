'use client';

import { use, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import Link from 'next/link';
import { SPORTS, SPORT_ROLES } from '@scoreocean/shared';

const STATUS_COLOR: Record<string, string> = {
  AVAILABLE: 'bg-green-500/10 text-green-400',
  IN_AUCTION: 'bg-yellow-500/10 text-yellow-400 animate-pulse',
  SOLD: 'bg-purple-500/10 text-purple-400',
  UNSOLD: 'bg-red-500/10 text-red-400',
  WITHDRAWN: 'bg-white/5 text-white/30',
};

export default function AuctionPlayersPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');

  const { data: auction } = useQuery({
    queryKey: ['auction', id],
    queryFn: () => api.get(`/auctions/${id}`).then(r => r.data.data),
  });

  const { data: players = [], isLoading } = useQuery({
    queryKey: ['players', id, filterStatus],
    queryFn: () => api.get(`/players?auctionId=${id}${filterStatus ? `&status=${filterStatus}` : ''}`).then(r => r.data.data),
  });

  const [form, setForm] = useState({
    name: '', sport: 'Cricket', role: '', country: 'India',
    isOverseas: false, baseBid: '', categoryId: '', age: '', jerseyNumber: '',
  });

  const addMutation = useMutation({
    mutationFn: (data: any) => api.post('/players', { ...data, auctionId: id }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['players', id] }); setShowAdd(false); setForm({ name: '', sport: 'Cricket', role: '', country: 'India', isOverseas: false, baseBid: '', categoryId: '', age: '', jerseyNumber: '' }); },
  });

  const deleteMutation = useMutation({
    mutationFn: (pid: string) => api.delete(`/players/${pid}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['players', id] }),
  });

  const categories = auction?.categories ?? [];
  const settings = auction?.settings as any;
  const roles = SPORT_ROLES[form.sport] ?? [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link href={`/auctions/${id}`} className="text-white/40 hover:text-white text-sm">← {auction?.name ?? 'Auction'}</Link>
          </div>
          <h1 className="text-2xl font-black text-white">Players</h1>
          <p className="text-white/40 text-sm">{players.length} registered</p>
        </div>
        <button onClick={() => setShowAdd(!showAdd)}
          className="bg-ocean-500 hover:bg-ocean-400 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors">
          + Add Player
        </button>
      </div>

      {/* Add player form */}
      {showAdd && (
        <div className="bg-white/5 border border-ocean-500/30 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white">Add New Player</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'Name *', key: 'name', placeholder: 'Player name' },
              { label: 'Country', key: 'country', placeholder: 'India' },
              { label: 'Age', key: 'age', placeholder: '25', type: 'number' },
              { label: 'Jersey #', key: 'jerseyNumber', placeholder: '18', type: 'number' },
            ].map(f => (
              <div key={f.key}>
                <label className="block text-xs text-ocean-200 mb-1">{f.label}</label>
                <input type={f.type ?? 'text'} placeholder={f.placeholder}
                  value={(form as any)[f.key]}
                  onChange={e => setForm({ ...form, [f.key]: e.target.value })}
                  className="w-full bg-white/5 border border-white/20 text-white placeholder:text-white/30 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-ocean-500" />
              </div>
            ))}
            <div>
              <label className="block text-xs text-ocean-200 mb-1">Sport</label>
              <select value={form.sport} onChange={e => setForm({ ...form, sport: e.target.value, role: '' })}
                className="w-full bg-slate-800 border border-white/20 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-ocean-500">
                {SPORTS.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-ocean-200 mb-1">Role</label>
              <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}
                className="w-full bg-slate-800 border border-white/20 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-ocean-500">
                <option value="">Select role...</option>
                {roles.map((r: string) => <option key={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-ocean-200 mb-1">Category</label>
              <select value={form.categoryId} onChange={e => setForm({ ...form, categoryId: e.target.value })}
                className="w-full bg-slate-800 border border-white/20 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-ocean-500">
                <option value="">Default</option>
                {categories.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-ocean-200 mb-1">Base Bid Override</label>
              <input type="number" placeholder={`Default: ${settings?.currencyUnit}${(settings?.baseBid ?? 0).toLocaleString()}`}
                value={form.baseBid} onChange={e => setForm({ ...form, baseBid: e.target.value })}
                className="w-full bg-white/5 border border-white/20 text-white placeholder:text-white/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-ocean-500" />
            </div>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.isOverseas} onChange={e => setForm({ ...form, isOverseas: e.target.checked })}
              className="w-4 h-4 accent-ocean-500" />
            <span className="text-sm text-white/70">Overseas player</span>
          </label>
          <div className="flex gap-3">
            <button onClick={() => addMutation.mutate({ ...form, baseBid: form.baseBid ? Number(form.baseBid) : undefined, age: form.age ? Number(form.age) : undefined, jerseyNumber: form.jerseyNumber ? Number(form.jerseyNumber) : undefined, categoryId: form.categoryId || undefined })}
              disabled={!form.name || addMutation.isPending}
              className="bg-ocean-500 hover:bg-ocean-400 disabled:opacity-50 text-white text-sm font-semibold px-5 py-2 rounded-lg transition-colors">
              {addMutation.isPending ? 'Adding...' : 'Add Player'}
            </button>
            <button onClick={() => setShowAdd(false)} className="text-white/40 hover:text-white text-sm px-4 py-2 transition-colors">Cancel</button>
          </div>
        </div>
      )}

      {/* Filter */}
      <div className="flex gap-2 flex-wrap">
        {['', 'AVAILABLE', 'SOLD', 'UNSOLD', 'IN_AUCTION'].map(s => (
          <button key={s} onClick={() => setFilterStatus(s)}
            className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
              filterStatus === s ? 'bg-ocean-500/20 border-ocean-500/50 text-ocean-300' : 'bg-white/5 border-white/10 text-white/50 hover:border-white/30'
            }`}>
            {s || 'All'} {s && `(${players.filter((p: any) => p.status === s).length})`}
          </button>
        ))}
      </div>

      {/* Players table */}
      {isLoading ? (
        <div className="text-white/40 text-sm">Loading...</div>
      ) : players.length === 0 ? (
        <div className="text-center py-16 border border-white/5 rounded-2xl">
          <div className="text-5xl mb-3">👤</div>
          <p className="text-white/40 text-sm">No players found. Add your first player above.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-white/40 border-b border-white/10">
                <th className="pb-2 font-medium">Player</th>
                <th className="pb-2 font-medium">Role</th>
                <th className="pb-2 font-medium">Category</th>
                <th className="pb-2 font-medium">Base Bid</th>
                <th className="pb-2 font-medium">Status</th>
                <th className="pb-2 font-medium">Sold To</th>
                <th className="pb-2 font-medium"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {players.map((p: any) => (
                <tr key={p.id} className="hover:bg-white/3 transition-colors">
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold text-white/60 shrink-0">
                        {p.name[0]}
                      </div>
                      <div>
                        <p className="font-semibold text-white">{p.name}</p>
                        <p className="text-xs text-white/40">{p.country}{p.isOverseas ? ' 🌍' : ''}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 pr-4 text-white/60">{p.role ?? '—'}</td>
                  <td className="py-3 pr-4">
                    {p.category ? (
                      <span className="text-xs px-2 py-0.5 rounded-full font-semibold"
                        style={{ backgroundColor: `${p.category.color}22`, color: p.category.color }}>
                        {p.category.name}
                      </span>
                    ) : <span className="text-white/30">—</span>}
                  </td>
                  <td className="py-3 pr-4 text-white/70">
                    {settings?.currencyUnit}{(p.baseBid ?? p.category?.baseBid ?? settings?.baseBid ?? 0).toLocaleString()}
                  </td>
                  <td className="py-3 pr-4">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${STATUS_COLOR[p.status] ?? ''}`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-white/60 text-xs">
                    {p.soldRecord ? (
                      <span>{p.soldRecord.team?.name} · {settings?.currencyUnit}{p.soldRecord.soldAmount.toLocaleString()}</span>
                    ) : '—'}
                  </td>
                  <td className="py-3">
                    <button onClick={() => { if (confirm(`Remove ${p.name}?`)) deleteMutation.mutate(p.id); }}
                      className="text-xs text-red-400/50 hover:text-red-400 transition-colors">✕</button>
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
