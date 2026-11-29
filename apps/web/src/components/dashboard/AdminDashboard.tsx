'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import Link from 'next/link';

export function AdminDashboard() {
  const { data: tournaments } = useQuery({
    queryKey: ['tournaments'],
    queryFn: () => api.get('/tournaments').then(r => r.data.data.tournaments ?? []),
  });
  const { data: auctions = [] } = useQuery({
    queryKey: ['auctions'],
    queryFn: () => api.get('/auctions').then(r => r.data.data),
  });

  const liveAuctions = (auctions as any[]).filter((a: any) => a.status === 'ACTIVE');
  const completedAuctions = (auctions as any[]).filter((a: any) => a.status === 'COMPLETED');

  return (
    <div className="p-6 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white">Super Admin Dashboard</h1>
          <p className="text-white/50 text-sm">Full platform overview</p>
        </div>
        <div className="flex gap-3">
          <Link href="/tournaments/new" className="bg-ocean-500 hover:bg-ocean-400 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors">
            + Tournament
          </Link>
          <Link href="/auctions/new" className="bg-gold/80 hover:bg-gold text-black text-sm font-semibold px-4 py-2 rounded-lg transition-colors">
            🔨 New Auction
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Tournaments', value: (tournaments as any[])?.length ?? 0, icon: '🏆', href: '/tournaments' },
          { label: 'Auctions',    value: (auctions as any[]).length,          icon: '🔨', href: '/auctions' },
          { label: 'Live Now',    value: liveAuctions.length,                 icon: '🔴', href: '/auctions' },
          { label: 'Completed',   value: completedAuctions.length,            icon: '✅', href: '/auctions' },
        ].map(s => (
          <Link key={s.label} href={s.href} className="bg-white/5 hover:bg-white/8 border border-white/10 rounded-xl p-4 transition-colors">
            <div className="text-2xl mb-1">{s.icon}</div>
            <div className="text-2xl font-black text-white">{s.value}</div>
            <div className="text-xs text-white/50">{s.label}</div>
          </Link>
        ))}
      </div>

      <section>
        <h2 className="text-sm font-semibold text-white/50 uppercase tracking-wider mb-3">Recent Auctions</h2>
        <div className="space-y-2">
          {(auctions as any[]).slice(0, 5).map((a: any) => (
            <Link key={a.id} href={`/auctions/${a.id}`}
              className="flex items-center justify-between bg-white/5 hover:bg-white/8 border border-white/10 rounded-xl px-5 py-4 transition-colors">
              <div>
                <p className="font-semibold text-white text-sm">{a.name}</p>
                <p className="text-xs text-white/40">{a.tournament?.name} · {a.sport}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${a.mode === 'TRIAL' ? 'bg-yellow-500/10 text-yellow-400' : 'bg-green-500/10 text-green-400'}`}>
                  {a.mode}
                </span>
                <span className="text-xs text-white/40">{a.status}</span>
                <span className="text-white/20">→</span>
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
