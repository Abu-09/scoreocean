'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import Link from 'next/link';

export function AuctioneerDashboard() {
  const { data: auctions = [] } = useQuery({
    queryKey: ['auctions'],
    queryFn: () => api.get('/auctions').then(r => r.data.data),
  });

  const live     = (auctions as any[]).filter((a: any) => a.status === 'ACTIVE');
  const draft    = (auctions as any[]).filter((a: any) => a.status === 'DRAFT' || a.status === 'SCHEDULED');
  const complete = (auctions as any[]).filter((a: any) => a.status === 'COMPLETED');

  return (
    <div className="p-6 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white">Auctioneer Dashboard</h1>
          <p className="text-white/50 text-sm">Manage and run your auctions</p>
        </div>
        <Link href="/auctions/new" className="bg-gold/80 hover:bg-gold text-black text-sm font-bold px-4 py-2 rounded-lg transition-colors">
          🔨 New Auction
        </Link>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Live Now', value: live.length,     icon: '🔴', color: 'text-red-400' },
          { label: 'Draft',    value: draft.length,    icon: '📋', color: 'text-white' },
          { label: 'Done',     value: complete.length, icon: '✅', color: 'text-green-400' },
        ].map(s => (
          <div key={s.label} className="bg-white/5 border border-white/10 rounded-xl p-4 text-center">
            <div className="text-2xl mb-1">{s.icon}</div>
            <div className={`text-3xl font-black ${s.color}`}>{s.value}</div>
            <div className="text-xs text-white/50 mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Live auctions — high priority */}
      {live.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-red-400 uppercase tracking-wider mb-3">🔴 Live Auctions</h2>
          {live.map((a: any) => (
            <Link key={a.id} href={`/auction/${a.id}`} target="_blank"
              className="flex items-center justify-between bg-red-500/10 border border-red-500/20 rounded-xl px-5 py-4 mb-2 hover:bg-red-500/15 transition-colors">
              <div>
                <p className="font-bold text-white">{a.name}</p>
                <p className="text-xs text-white/40">{a.tournament?.name}</p>
              </div>
              <span className="text-sm font-bold text-red-400 animate-pulse">GO TO ROOM →</span>
            </Link>
          ))}
        </section>
      )}

      {/* All auctions */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-white/50 uppercase tracking-wider">All Auctions</h2>
          <Link href="/auctions" className="text-xs text-ocean-400 hover:text-ocean-300">View all →</Link>
        </div>
        <div className="space-y-2">
          {(auctions as any[]).slice(0, 6).map((a: any) => (
            <Link key={a.id} href={`/auctions/${a.id}`}
              className="flex items-center justify-between bg-white/5 hover:bg-white/8 border border-white/10 rounded-xl px-5 py-3 transition-colors">
              <div>
                <p className="font-semibold text-white text-sm">{a.name}</p>
                <p className="text-xs text-white/40">
                  {a._count?.players ?? 0} players · {a._count?.teams ?? 0} teams
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                  a.mode === 'TRIAL' ? 'bg-yellow-500/10 text-yellow-400' : 'bg-green-500/10 text-green-400'
                }`}>{a.mode}</span>
                <span className="text-xs text-white/40">{a.status}</span>
              </div>
            </Link>
          ))}
          {(auctions as any[]).length === 0 && (
            <div className="text-center py-10 border border-white/5 rounded-xl text-white/30 text-sm">
              No auctions yet. <Link href="/auctions/new" className="text-ocean-400 hover:underline">Create one →</Link>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
