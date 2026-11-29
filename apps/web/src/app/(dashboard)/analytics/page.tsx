'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export default function AnalyticsPage() {
  const [auctionId, setAuctionId] = useState('');

  const { data: auctions = [] } = useQuery({
    queryKey: ['auctions'],
    queryFn: () => api.get('/auctions').then(r => r.data.data),
  });

  const { data: analytics, isLoading } = useQuery({
    queryKey: ['analytics', auctionId],
    queryFn: () => api.get(`/analytics/auction/${auctionId}`).then(r => r.data.data),
    enabled: !!auctionId,
  });

  const s = analytics?.summary;
  const currency = analytics?.teams?.[0]?.purseTotal ? '₹' : '₹';

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white">Analytics</h1>
          <p className="text-white/50 text-sm">Auction insights and reports</p>
        </div>
      </div>

      <select value={auctionId} onChange={e => setAuctionId(e.target.value)}
        className="bg-slate-800 border border-white/20 text-white rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-ocean-500">
        <option value="">Select an auction...</option>
        {auctions.map((a: any) => <option key={a.id} value={a.id}>{a.name}</option>)}
      </select>

      {!auctionId ? (
        <div className="text-center py-16 border border-white/5 rounded-2xl">
          <div className="text-5xl mb-3">📊</div>
          <p className="text-white/40 text-sm">Select an auction to view analytics</p>
        </div>
      ) : isLoading ? (
        <div className="text-white/40 text-sm">Loading analytics...</div>
      ) : (
        <div className="space-y-6">
          {/* Summary cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Total Players', value: s?.totalPlayers ?? 0, icon: '👤' },
              { label: 'Players Sold', value: s?.soldPlayers ?? 0, icon: '✅', color: 'text-green-400' },
              { label: 'Unsold', value: s?.unsoldPlayers ?? 0, icon: '❌', color: 'text-red-400' },
              { label: 'Total Bids', value: s?.totalBids ?? 0, icon: '🔨' },
              { label: 'Total Spent', value: `₹${((s?.totalSpent ?? 0) / 100000).toFixed(1)}L`, icon: '💰', color: 'text-yellow-400' },
              { label: 'Avg Sale Price', value: `₹${((s?.avgSoldPrice ?? 0) / 100000).toFixed(1)}L`, icon: '📈' },
              { label: 'Highest Sale', value: `₹${((s?.highestSale ?? 0) / 100000).toFixed(1)}L`, icon: '🏆', color: 'text-gold' },
              { label: 'Lowest Sale', value: `₹${((s?.lowestSale ?? 0) / 100000).toFixed(1)}L`, icon: '📉' },
            ].map(card => (
              <div key={card.label} className="bg-white/5 border border-white/10 rounded-xl p-4">
                <div className="text-xl mb-1">{card.icon}</div>
                <div className={`text-xl font-black ${card.color ?? 'text-white'}`}>{card.value}</div>
                <div className="text-xs text-white/40">{card.label}</div>
              </div>
            ))}
          </div>

          {/* Top sales */}
          {analytics?.topSales?.length > 0 && (
            <div className="bg-white/5 border border-white/10 rounded-xl p-5">
              <h2 className="text-sm font-bold text-white mb-4">🏆 Top Sales</h2>
              <div className="space-y-2">
                {analytics.topSales.map((sale: any, i: number) => (
                  <div key={sale.id} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-white/30 w-5">#{i + 1}</span>
                      <div>
                        <p className="text-sm font-semibold text-white">{sale.player?.name}</p>
                        <p className="text-xs text-white/40">{sale.player?.category?.name} · {sale.team?.name}</p>
                      </div>
                    </div>
                    <span className="text-sm font-bold text-yellow-400">₹{sale.soldAmount.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Teams breakdown */}
          {analytics?.teams?.length > 0 && (
            <div className="bg-white/5 border border-white/10 rounded-xl p-5">
              <h2 className="text-sm font-bold text-white mb-4">🛡 Team Breakdown</h2>
              <div className="space-y-3">
                {analytics.teams.map((t: any) => {
                  const spentPct = t.purseTotal > 0 ? (t.purseSpent / t.purseTotal) * 100 : 0;
                  return (
                    <div key={t.id} className="flex items-center gap-4">
                      <div className="w-24 text-xs text-white/70 font-semibold truncate">{t.name}</div>
                      <div className="flex-1">
                        <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                          <div className="h-full bg-ocean-500 rounded-full" style={{ width: `${spentPct}%` }} />
                        </div>
                      </div>
                      <div className="text-xs text-right w-32">
                        <span className="text-white font-semibold">₹{(t.purseSpent / 100000).toFixed(1)}L</span>
                        <span className="text-white/30"> / ₹{(t.purseTotal / 100000).toFixed(1)}L</span>
                      </div>
                      <span className="text-xs text-white/40 w-16 text-right">{t.playerCount} players</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
