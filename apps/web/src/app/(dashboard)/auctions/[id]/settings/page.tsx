'use client';

import { use, useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import Link from 'next/link';
import { CURRENCY_PRESETS } from '@scoreocean/shared';

export default function AuctionSettingsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();

  const { data: auction } = useQuery({
    queryKey: ['auction', id],
    queryFn: () => api.get(`/auctions/${id}`).then(r => r.data.data),
  });

  const [settings, setSettings] = useState<any>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (auction?.settings) setSettings({ ...auction.settings });
  }, [auction]);

  const saveMutation = useMutation({
    mutationFn: (data: any) => api.patch(`/auctions/${id}/settings`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['auction', id] });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    },
  });

  if (!settings) return <div className="p-6 text-white/40">Loading settings...</div>;

  const isActive = auction?.status === 'ACTIVE' || auction?.status === 'PAUSED';

  function set(key: string, value: any) {
    setSettings((s: any) => ({ ...s, [key]: value }));
  }

  const inputCls = "w-full bg-white/5 border border-white/20 text-white rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-ocean-500 disabled:opacity-40";
  const selectCls = "w-full bg-slate-800 border border-white/20 text-white rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-ocean-500";
  const labelCls = "block text-xs font-medium text-ocean-200 mb-1.5";

  return (
    <div className="p-6 max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link href={`/auctions/${id}`} className="text-white/40 hover:text-white text-sm">← {auction?.name}</Link>
          <h1 className="text-2xl font-black text-white mt-1">Auction Settings</h1>
        </div>
        {isActive && (
          <span className="text-xs bg-green-500/10 border border-green-500/30 text-green-400 px-3 py-1.5 rounded-full">
            🔴 Auction is LIVE — changes apply immediately
          </span>
        )}
      </div>

      {saved && (
        <div className="bg-green-500/10 border border-green-500/30 text-green-400 text-sm px-4 py-3 rounded-lg">
          ✅ Settings saved{isActive ? ' and broadcast to all participants' : ''}
        </div>
      )}

      {/* Currency & Purse */}
      <section className="bg-white/5 border border-white/10 rounded-xl p-5 space-y-4">
        <h2 className="text-xs font-bold text-white/40 uppercase tracking-widest">Currency & Purse</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Currency Symbol</label>
            <select value={settings.currencyUnit} onChange={e => { const p = CURRENCY_PRESETS.find(c => c.unit === e.target.value); set('currencyUnit', e.target.value); if (p) set('currencyLabel', p.label.split(' ')[0]); }} className={selectCls}>
              {CURRENCY_PRESETS.map(c => <option key={c.unit} value={c.unit}>{c.unit} — {c.label}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Purse per Team</label>
            <input type="number" value={settings.purseTotal} onChange={e => set('purseTotal', Number(e.target.value))} className={inputCls} />
          </div>
        </div>
      </section>

      {/* Bidding rules */}
      <section className="bg-white/5 border border-white/10 rounded-xl p-5 space-y-4">
        <h2 className="text-xs font-bold text-white/40 uppercase tracking-widest">Bidding Rules</h2>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className={labelCls}>Base Bid</label>
            <input type="number" value={settings.baseBid} onChange={e => set('baseBid', Number(e.target.value))} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Bid Increment</label>
            <input type="number" value={settings.bidIncrement} onChange={e => set('bidIncrement', Number(e.target.value))} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Timer (seconds)</label>
            <input type="number" min={5} max={120} value={settings.bidTimerSeconds} onChange={e => set('bidTimerSeconds', Number(e.target.value))} className={inputCls} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Bid Mode</label>
            <select value={settings.bidMode} onChange={e => set('bidMode', e.target.value)} className={selectCls}>
              <option value="REALTIME">Real-time (live)</option>
              <option value="TIMED_AUTO">Timed auto-bid</option>
              <option value="BOTH">Both</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Re-auction Rounds</label>
            <input type="number" min={0} max={5} value={settings.unsoldRounds} onChange={e => set('unsoldRounds', Number(e.target.value))} className={inputCls} />
          </div>
        </div>
      </section>

      {/* Squad limits */}
      <section className="bg-white/5 border border-white/10 rounded-xl p-5 space-y-4">
        <h2 className="text-xs font-bold text-white/40 uppercase tracking-widest">Squad Limits</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Min Players / Team</label>
            <input type="number" value={settings.minPlayersPerTeam} onChange={e => set('minPlayersPerTeam', Number(e.target.value))} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Max Players / Team</label>
            <input type="number" value={settings.maxPlayersPerTeam} onChange={e => set('maxPlayersPerTeam', Number(e.target.value))} className={inputCls} />
          </div>
        </div>
      </section>

      {/* Player selection */}
      <section className="bg-white/5 border border-white/10 rounded-xl p-5 space-y-4">
        <h2 className="text-xs font-bold text-white/40 uppercase tracking-widest">Player Selection</h2>
        <div>
          <label className={labelCls}>Selection Method</label>
          <select value={settings.playerSelectionMethod} onChange={e => set('playerSelectionMethod', e.target.value)} className={selectCls}>
            <option value="SEQUENTIAL">Sequential (top to bottom)</option>
            <option value="RANDOM">Random shuffle</option>
            <option value="MANUAL">Manual (auctioneer picks)</option>
          </select>
        </div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={settings.autoAdvance} onChange={e => set('autoAdvance', e.target.checked)} className="w-4 h-4 accent-ocean-500" />
          <span className="text-sm text-white/70">Auto-advance to next player after sold/unsold</span>
        </label>
      </section>

      <button
        onClick={() => saveMutation.mutate(settings)}
        disabled={saveMutation.isPending}
        className="bg-ocean-500 hover:bg-ocean-400 disabled:opacity-50 text-white font-bold px-8 py-3 rounded-xl transition-colors text-sm">
        {saveMutation.isPending ? 'Saving...' : isActive ? '📡 Save & Broadcast Live' : '💾 Save Settings'}
      </button>
    </div>
  );
}
