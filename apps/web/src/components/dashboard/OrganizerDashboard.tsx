'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import Link from 'next/link';

export function OrganizerDashboard() {
  const { data: tourData } = useQuery({
    queryKey: ['tournaments'],
    queryFn: () => api.get('/tournaments').then(r => r.data.data),
  });
  const { data: auctions = [] } = useQuery({
    queryKey: ['auctions'],
    queryFn: () => api.get('/auctions').then(r => r.data.data),
  });

  const tournaments = tourData?.tournaments ?? [];
  const activeTournaments = tournaments.filter((t: any) => t.status === 'ACTIVE' || t.status === 'REGISTRATION_OPEN');
  const liveAuctions = (auctions as any[]).filter((a: any) => a.status === 'ACTIVE');

  return (
    <div className="p-6 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white">Organizer Dashboard</h1>
          <p className="text-white/50 text-sm">Manage your tournaments and auctions</p>
        </div>
        <div className="flex gap-3">
          <Link href="/tournaments/new" className="bg-ocean-500 hover:bg-ocean-400 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors">
            + New Tournament
          </Link>
          <Link href="/auctions/new" className="bg-gold/80 hover:bg-gold text-black text-sm font-semibold px-4 py-2 rounded-lg transition-colors">
            🔨 New Auction
          </Link>
        </div>
      </div>

      {/* Key metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'My Tournaments', value: tournaments.length,     icon: '🏆', href: '/tournaments', color: 'text-white' },
          { label: 'Active',         value: activeTournaments.length, icon: '🟢', href: '/tournaments', color: 'text-green-400' },
          { label: 'My Auctions',    value: (auctions as any[]).length, icon: '🔨', href: '/auctions', color: 'text-white' },
          { label: 'Live Auctions',  value: liveAuctions.length,    icon: '🔴', href: '/auctions', color: 'text-red-400' },
        ].map(s => (
          <Link key={s.label} href={s.href} className="bg-white/5 hover:bg-white/8 border border-white/10 rounded-xl p-4 transition-colors">
            <div className="text-2xl mb-1">{s.icon}</div>
            <div className={`text-2xl font-black ${s.color}`}>{s.value}</div>
            <div className="text-xs text-white/50">{s.label}</div>
          </Link>
        ))}
      </div>

      {/* Quick actions */}
      <div className="bg-white/5 border border-white/10 rounded-xl p-5">
        <h2 className="text-sm font-bold text-white mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { href: '/tournaments/new', icon: '🏆', label: 'Create Tournament', color: 'border-ocean-400/20 text-ocean-400' },
            { href: '/auctions/new',    icon: '🔨', label: 'Create Auction',    color: 'border-yellow-400/20 text-yellow-400' },
            { href: '/players',         icon: '👤', label: 'Register Players',  color: 'border-green-400/20 text-green-400' },
            { href: '/teams',           icon: '🛡',  label: 'Manage Teams',     color: 'border-purple-400/20 text-purple-400' },
          ].map(a => (
            <Link key={a.href} href={a.href}
              className={`text-center p-3 rounded-xl border ${a.color} bg-white/5 hover:bg-white/10 transition-colors`}>
              <div className="text-xl mb-1">{a.icon}</div>
              <p className="text-xs font-semibold">{a.label}</p>
            </Link>
          ))}
        </div>
      </div>

      {/* Recent tournaments */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-white/50 uppercase tracking-wider">My Tournaments</h2>
          <Link href="/tournaments" className="text-xs text-ocean-400 hover:text-ocean-300">View all →</Link>
        </div>
        <div className="space-y-2">
          {tournaments.slice(0, 4).map((t: any) => (
            <Link key={t.id} href={`/tournaments/${t.id}`}
              className="flex items-center justify-between bg-white/5 hover:bg-white/8 border border-white/10 rounded-xl px-5 py-3 transition-colors">
              <div>
                <p className="font-semibold text-white text-sm">{t.name}</p>
                <p className="text-xs text-white/40">{t.sport} · {t._count?.teams ?? 0} teams registered</p>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                t.status === 'REGISTRATION_OPEN' ? 'bg-ocean-500/10 text-ocean-400' :
                t.status === 'ACTIVE' ? 'bg-green-500/10 text-green-400' :
                'bg-white/5 text-white/40'
              }`}>{t.status?.replace('_', ' ')}</span>
            </Link>
          ))}
          {tournaments.length === 0 && (
            <div className="text-center py-10 border border-white/5 rounded-xl text-white/30 text-sm">
              No tournaments yet. <Link href="/tournaments/new" className="text-ocean-400 hover:underline">Create your first →</Link>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
