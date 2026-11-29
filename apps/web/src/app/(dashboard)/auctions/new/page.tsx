'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useMutation } from '@tanstack/react-query';
import { api } from '@/lib/api';
import Link from 'next/link';
import { SPORTS, CURRENCY_PRESETS, DEFAULT_AUCTION_SETTINGS } from '@scoreocean/shared';

function NewAuctionForm() {
  const router = useRouter();
  const params = useSearchParams();
  const prefillTournament = params.get('tournamentId') ?? '';

  const [form, setForm] = useState({
    tournamentId: prefillTournament,
    name: '',
    sport: 'Cricket',
    mode: 'TRIAL' as 'TRIAL' | 'LIVE',
    description: '',
    settings: { ...DEFAULT_AUCTION_SETTINGS },
  });
  const [error, setError] = useState('');

  const { data: tournaments = [] } = useQuery({
    queryKey: ['tournaments-select'],
    queryFn: () => api.get('/tournaments').then(r => r.data.data.tournaments ?? []),
  });

  const mutation = useMutation({
    mutationFn: (data: any) => api.post('/auctions', data),
    onSuccess: (res) => router.push(`/auctions/${res.data.data.id}`),
    onError: (e: any) => setError(e.response?.data?.error?.message ?? 'Failed to create'),
  });

  function setSetting(key: string, value: any) {
    setForm(f => ({ ...f, settings: { ...f.settings, [key]: value } }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.tournamentId) { setError('Please select a tournament'); return; }
    mutation.mutate(form);
  }

  const inputCls = "w-full bg-white/5 border border-white/20 text-white placeholder:text-white/30 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-ocean-500";
  const selectCls = "w-full bg-slate-800 border border-white/20 text-white rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-ocean-500";
  const labelCls = "block text-xs font-medium text-ocean-200 mb-1.5";

  return (
    <div className="p-6 max-w-3xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/auctions" className="text-white/40 hover:text-white text-sm">← Auctions</Link>
        <span className="text-white/20">/</span>
        <span className="text-white text-sm">New Auction</span>
      </div>
      <h1 className="text-2xl font-black text-white mb-6">Create Auction</h1>

      {error && <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3 rounded-lg mb-4">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Basic info */}
        <section className="space-y-4">
          <h2 className="text-xs font-bold text-white/40 uppercase tracking-widest">Basic Info</h2>

          <div>
            <label className={labelCls}>Tournament *</label>
            <select value={form.tournamentId} onChange={e => setForm({ ...form, tournamentId: e.target.value })} className={selectCls}>
              <option value="">Select tournament...</option>
              {tournaments.map((t: any) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Auction Name *</label>
              <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                className={inputCls} placeholder="IPL 2026 Mega Auction" />
            </div>
            <div>
              <label className={labelCls}>Sport</label>
              <select value={form.sport} onChange={e => setForm({ ...form, sport: e.target.value })} className={selectCls}>
                {SPORTS.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>

          {/* Mode toggle */}
          <div>
            <label className={labelCls}>Auction Mode</label>
            <div className="flex gap-3">
              {(['TRIAL', 'LIVE'] as const).map(m => (
                <button key={m} type="button" onClick={() => setForm({ ...form, mode: m })}
                  className={`flex-1 py-3 rounded-xl text-sm font-semibold border transition-all ${
                    form.mode === m
                      ? m === 'TRIAL'
                        ? 'bg-yellow-500/20 border-yellow-500/50 text-yellow-400'
                        : 'bg-green-500/20 border-green-500/50 text-green-400'
                      : 'bg-white/5 border-white/10 text-white/40 hover:border-white/30'
                  }`}>
                  {m === 'TRIAL' ? '⚠️ Trial (Practice)' : '✅ Live (Official)'}
                </button>
              ))}
            </div>
            {form.mode === 'TRIAL' && (
              <p className="text-xs text-yellow-400/60 mt-2">Trial mode lets you practice the auction flow — results are not counted as official.</p>
            )}
          </div>
        </section>

        {/* Auction settings */}
        <section className="space-y-4">
          <h2 className="text-xs font-bold text-white/40 uppercase tracking-widest">Auction Rules</h2>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Currency</label>
              <select value={form.settings.currencyUnit}
                onChange={e => {
                  const preset = CURRENCY_PRESETS.find(c => c.unit === e.target.value);
                  setSetting('currencyUnit', e.target.value);
                  if (preset) setSetting('currencyLabel', preset.label.split(' ')[0]);
                }}
                className={selectCls}>
                {CURRENCY_PRESETS.map(c => <option key={c.unit} value={c.unit}>{c.unit} — {c.label}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Purse per Team</label>
              <input type="number" value={form.settings.purseTotal}
                onChange={e => setSetting('purseTotal', Number(e.target.value))}
                className={inputCls} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Base Bid</label>
              <input type="number" value={form.settings.baseBid}
                onChange={e => setSetting('baseBid', Number(e.target.value))} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Bid Increment</label>
              <input type="number" value={form.settings.bidIncrement}
                onChange={e => setSetting('bidIncrement', Number(e.target.value))} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Bid Timer (sec)</label>
              <input type="number" min={5} max={120} value={form.settings.bidTimerSeconds}
                onChange={e => setSetting('bidTimerSeconds', Number(e.target.value))} className={inputCls} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Min Players / Team</label>
              <input type="number" value={form.settings.minPlayersPerTeam}
                onChange={e => setSetting('minPlayersPerTeam', Number(e.target.value))} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Max Players / Team</label>
              <input type="number" value={form.settings.maxPlayersPerTeam}
                onChange={e => setSetting('maxPlayersPerTeam', Number(e.target.value))} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Unsold Re-auction Rounds</label>
              <input type="number" min={0} max={5} value={form.settings.unsoldRounds}
                onChange={e => setSetting('unsoldRounds', Number(e.target.value))} className={inputCls} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Player Selection Method</label>
              <select value={form.settings.playerSelectionMethod}
                onChange={e => setSetting('playerSelectionMethod', e.target.value)} className={selectCls}>
                <option value="SEQUENTIAL">Sequential (top to bottom)</option>
                <option value="RANDOM">Random shuffle</option>
                <option value="MANUAL">Manual (auctioneer picks)</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Bid Mode</label>
              <select value={form.settings.bidMode}
                onChange={e => setSetting('bidMode', e.target.value)} className={selectCls}>
                <option value="REALTIME">Real-time (live)</option>
                <option value="TIMED_AUTO">Timed auto-bid</option>
                <option value="BOTH">Both</option>
              </select>
            </div>
          </div>

          <div className="flex gap-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.settings.autoAdvance}
                onChange={e => setSetting('autoAdvance', e.target.checked)}
                className="w-4 h-4 accent-ocean-500" />
              <span className="text-sm text-white/70">Auto-advance to next player after sold/unsold</span>
            </label>
          </div>
        </section>

        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={mutation.isPending}
            className="bg-gold/80 hover:bg-gold disabled:opacity-50 text-black font-bold px-6 py-2.5 rounded-lg transition-colors text-sm">
            {mutation.isPending ? 'Creating...' : '🔨 Create Auction'}
          </button>
          <Link href="/auctions" className="text-white/40 hover:text-white px-4 py-2.5 text-sm transition-colors">Cancel</Link>
        </div>
      </form>
    </div>
  );
}

export default function NewAuctionPage() {
  return <Suspense fallback={<div className="p-6 text-white/40">Loading...</div>}><NewAuctionForm /></Suspense>;
}
