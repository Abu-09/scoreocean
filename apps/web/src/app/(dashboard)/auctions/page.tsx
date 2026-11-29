'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import Link from 'next/link';

const STATUS_COLOR: Record<string, string> = {
  ACTIVE:    'bg-green-500/10 text-green-400',
  PAUSED:    'bg-yellow-500/10 text-yellow-400',
  DRAFT:     'bg-white/5 text-white/40',
  SCHEDULED: 'bg-ocean-500/10 text-ocean-400',
  COMPLETED: 'bg-purple-500/10 text-purple-400',
  CANCELLED: 'bg-red-500/10 text-red-400',
};

export default function AuctionsPage() {
  const { data: auctions = [], isLoading } = useQuery({
    queryKey: ['auctions'],
    queryFn: () => api.get('/auctions').then(r => r.data.data),
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white">Auctions</h1>
          <p className="text-white/50 text-sm">Manage and run player auctions</p>
        </div>
        <Link href="/auctions/new" className="bg-gold/80 hover:bg-gold text-black text-sm font-semibold px-4 py-2 rounded-lg transition-colors">
          🔨 New Auction
        </Link>
      </div>

      {isLoading ? (
        <div className="text-white/40 text-sm">Loading...</div>
      ) : auctions.length === 0 ? (
        <div className="text-center py-16 border border-white/5 rounded-2xl">
          <div className="text-5xl mb-4">🔨</div>
          <p className="text-white/40 mb-4">No auctions yet</p>
          <Link href="/auctions/new" className="text-ocean-400 hover:underline text-sm">Create your first auction →</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {auctions.map((a: any) => (
            <div key={a.id} className="bg-white/5 border border-white/10 rounded-xl px-5 py-4 flex items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <h3 className="font-bold text-white text-sm truncate">{a.name}</h3>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-semibold shrink-0 ${
                    a.mode === 'TRIAL' ? 'bg-yellow-500/10 text-yellow-400' : 'bg-green-500/10 text-green-400'
                  }`}>{a.mode}</span>
                </div>
                <p className="text-xs text-white/40">{a.tournament?.name} · {a.sport}</p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right text-xs text-white/40 hidden md:block">
                  <div>{a._count?.players ?? 0} players</div>
                  <div>{a._count?.teams ?? 0} teams</div>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${STATUS_COLOR[a.status] ?? 'bg-white/5 text-white/40'}`}>
                  {a.status}
                </span>
                <div className="flex gap-2">
                  <Link href={`/auctions/${a.id}`} className="text-xs bg-ocean-500/10 hover:bg-ocean-500/20 text-ocean-400 border border-ocean-400/20 px-3 py-1.5 rounded-lg transition-colors">
                    Manage
                  </Link>
                  <Link
                    href={`/live/${a.publicCode}`}
                    target="_blank"
                    className="text-xs bg-white/5 hover:bg-white/10 text-white/50 border border-white/10 px-3 py-1.5 rounded-lg transition-colors"
                  >
                    Live 🔗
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
