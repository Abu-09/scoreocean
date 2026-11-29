'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { SPORTS } from '@scoreocean/shared';
import Link from 'next/link';

export default function ScoutPage() {
  const [filters, setFilters] = useState({
    sport: '', city: '', role: '', minAge: '', maxAge: '', q: '',
  });
  const [searched, setSearched] = useState(false);

  function set(k: string, v: string) {
    setFilters(f => ({ ...f, [k]: v }));
  }

  const { data: results = [], isLoading, refetch } = useQuery({
    queryKey: ['scout', filters],
    queryFn: () => {
      const p = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => { if (v) p.set(k, v); });
      return api.get(`/profiles/players/search?${p}`).then(r => r.data.data);
    },
    enabled: false,
  });

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setSearched(true);
    refetch();
  }

  const inputCls = "w-full bg-white/5 border border-white/20 text-white placeholder:text-white/30 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-ocean-500";
  const selectCls = "w-full bg-slate-800 border border-white/20 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-ocean-500";

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-white flex items-center gap-2">
          🔍 Scout Mode
        </h1>
        <p className="text-white/50 text-sm mt-1">Search players by sport, location, role and age group</p>
      </div>

      {/* Search form */}
      <form onSubmit={handleSearch} className="bg-white/5 border border-white/10 rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-ocean-200 mb-1.5">Search by name</label>
            <input value={filters.q} onChange={e => set('q', e.target.value)}
              placeholder="Player name…" className={inputCls} />
          </div>
          <div>
            <label className="block text-xs text-ocean-200 mb-1.5">Sport</label>
            <select value={filters.sport} onChange={e => set('sport', e.target.value)} className={selectCls}>
              <option value="">All sports</option>
              {SPORTS.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-ocean-200 mb-1.5">Role / Position</label>
            <input value={filters.role} onChange={e => set('role', e.target.value)}
              placeholder="Batsman, Goalkeeper…" className={inputCls} />
          </div>
          <div>
            <label className="block text-xs text-ocean-200 mb-1.5">City</label>
            <input value={filters.city} onChange={e => set('city', e.target.value)}
              placeholder="Mumbai, Delhi…" className={inputCls} />
          </div>
          <div>
            <label className="block text-xs text-ocean-200 mb-1.5">Min Age</label>
            <input type="number" min={5} max={80} value={filters.minAge} onChange={e => set('minAge', e.target.value)}
              placeholder="16" className={inputCls} />
          </div>
          <div>
            <label className="block text-xs text-ocean-200 mb-1.5">Max Age</label>
            <input type="number" min={5} max={80} value={filters.maxAge} onChange={e => set('maxAge', e.target.value)}
              placeholder="35" className={inputCls} />
          </div>
        </div>
        <button type="submit"
          className="bg-ocean-500 hover:bg-ocean-400 text-white font-semibold px-6 py-2.5 rounded-lg text-sm transition-colors">
          🔍 Search Players
        </button>
      </form>

      {/* Results */}
      {!searched ? (
        <div className="text-center py-16 border border-white/5 rounded-2xl">
          <div className="text-5xl mb-3">🎯</div>
          <p className="text-white/40 text-sm">Use the filters above to find players</p>
          <p className="text-white/20 text-xs mt-1">Players must have a completed profile to appear here</p>
        </div>
      ) : isLoading ? (
        <div className="text-white/40 text-sm">Searching…</div>
      ) : (results as any[]).length === 0 ? (
        <div className="text-center py-12 border border-white/5 rounded-2xl">
          <p className="text-white/40 text-sm">No players found matching your criteria</p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-white/40">{(results as any[]).length} players found</p>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {(results as any[]).map((p: any) => (
              <div key={p.id} className="bg-white/5 border border-white/10 rounded-xl p-4 hover:bg-white/8 transition-colors">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-full bg-ocean-700 flex items-center justify-center text-sm font-black text-white">
                    {p.user?.name?.[0]?.toUpperCase() ?? '?'}
                  </div>
                  <div>
                    <p className="font-bold text-white text-sm">{p.user?.name}</p>
                    <p className="text-xs text-ocean-300">{p.primarySport}
                      {p.position ? ` · ${p.position}` : ''}</p>
                  </div>
                  {p.sorRating > 0 && (
                    <div className="ml-auto text-right">
                      <p className="text-xs text-white/40">SOR</p>
                      <p className="text-sm font-black text-gold">{p.sorRating.toFixed(0)}</p>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 text-xs text-white/50 mb-3">
                  {p.city && <span>📍 {p.city}{p.state ? `, ${p.state}` : ''}</span>}
                  {p.age && <span>🎂 {p.age}y</span>}
                  {p.gender && <span>{p.gender}</span>}
                  {p.isOverseas && <span className="text-orange-400">🌍 Overseas</span>}
                </div>

                {p.bio && (
                  <p className="text-xs text-white/40 leading-relaxed line-clamp-2 mb-3">{p.bio}</p>
                )}

                <Link
                  href={`/profile/${p.userId}`}
                  className="block text-center text-xs bg-ocean-500/10 hover:bg-ocean-500/20 text-ocean-400 border border-ocean-400/20 py-1.5 rounded-lg transition-colors"
                >
                  View Profile →
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
