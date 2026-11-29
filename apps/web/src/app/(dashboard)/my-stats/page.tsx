'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';
import { PermissionGate } from '@/components/ui/PermissionGate';
import Link from 'next/link';

const CRICKET_STATS = [
  { key: 'matches',       label: 'Matches',       icon: '🏏' },
  { key: 'runs',          label: 'Runs',           icon: '🏃' },
  { key: 'average',       label: 'Batting Avg',    icon: '📊' },
  { key: 'strikeRate',    label: 'Strike Rate',    icon: '⚡' },
  { key: 'wickets',       label: 'Wickets',        icon: '🎯' },
  { key: 'economy',       label: 'Economy',        icon: '💨' },
  { key: 'catches',       label: 'Catches',        icon: '🤲' },
  { key: 'halfCenturies', label: 'Half Centuries', icon: '5️⃣' },
  { key: 'centuries',     label: 'Centuries',      icon: '💯' },
];

export default function MyStatsPage() {
  const { user } = useAuthStore();

  const { data: profile, isLoading } = useQuery({
    queryKey: ['my-player-profile'],
    queryFn: () => api.get(`/profiles/player/${user?.id}`).then(r => r.data.data).catch(() => null),
    enabled: !!user,
  });

  if (isLoading) return <div className="p-6 text-white/40">Loading…</div>;

  if (!profile) {
    return (
      <div className="p-6 max-w-xl">
        <h1 className="text-2xl font-black text-white mb-4">My Stats</h1>
        <div className="bg-white/5 border border-white/10 rounded-xl p-8 text-center">
          <div className="text-4xl mb-3">📊</div>
          <p className="text-white/40 text-sm mb-4">Complete your profile first to track statistics</p>
          <Link href="/my-profile"
            className="bg-ocean-500 hover:bg-ocean-400 text-white text-sm font-semibold px-5 py-2 rounded-lg transition-colors">
            Create Profile →
          </Link>
        </div>
      </div>
    );
  }

  const stats = (profile?.stats ?? {}) as Record<string, any>;
  const sport = profile?.primarySport ?? 'Cricket';

  return (
    <div className="p-6 max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white">My Stats</h1>
          <p className="text-white/50 text-sm">{sport} · {profile?.position ?? 'All-round'}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-white/40">SOR Rating</p>
          <p className="text-3xl font-black text-gold">{(profile?.sorRating ?? 0).toFixed(0)}</p>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-3 md:grid-cols-4 gap-4">
        {CRICKET_STATS.map(s => (
          <div key={s.key} className="bg-white/5 border border-white/10 rounded-xl p-4 text-center hover:bg-white/8 transition-colors">
            <div className="text-xl mb-1">{s.icon}</div>
            <p className="text-2xl font-black text-white">{stats[s.key] ?? '—'}</p>
            <p className="text-xs text-white/40 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {Object.keys(stats).length === 0 && (
        <div className="bg-white/5 border border-white/10 rounded-xl p-8 text-center">
          <p className="text-white/40 text-sm">No stats recorded yet.</p>
          <p className="text-white/20 text-xs mt-1">Stats are updated as you play in tournaments.</p>
        </div>
      )}

      <div className="flex gap-3">
        <Link href="/my-profile" className="text-xs text-ocean-400 hover:text-ocean-300 transition-colors">
          Edit Profile →
        </Link>
        <Link href="/tournaments" className="text-xs text-ocean-400 hover:text-ocean-300 transition-colors">
          Browse Tournaments →
        </Link>
      </div>
    </div>
  );
}
