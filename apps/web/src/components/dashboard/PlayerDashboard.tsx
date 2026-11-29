'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';
import Link from 'next/link';

export function PlayerDashboard() {
  const { user } = useAuthStore();

  const { data: profile } = useQuery({
    queryKey: ['my-player-profile'],
    queryFn: () => api.get(`/profiles/player/${user?.id}`).then(r => r.data.data).catch(() => null),
    enabled: !!user,
  });

  const { data: tourData } = useQuery({
    queryKey: ['tournaments-open'],
    queryFn: () => api.get('/tournaments?status=REGISTRATION_OPEN').then(r => r.data.data),
  });

  const openTournaments = tourData?.tournaments ?? [];
  const profileComplete = !!profile;

  return (
    <div className="p-6 space-y-8">
      <div>
        <h1 className="text-2xl font-black text-white">Welcome, {user?.name} 👋</h1>
        <p className="text-white/50 text-sm">Your sports journey on Score Ocean</p>
      </div>

      {/* Profile completion prompt */}
      {!profileComplete && (
        <div className="bg-ocean-500/10 border border-ocean-500/30 rounded-xl p-5 flex items-center justify-between gap-4">
          <div>
            <p className="font-bold text-white text-sm">Complete your sports profile</p>
            <p className="text-xs text-ocean-300 mt-0.5">
              Teams and scouts can find you once your profile is set up.
            </p>
          </div>
          <Link href="/my-profile"
            className="shrink-0 bg-ocean-500 hover:bg-ocean-400 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors">
            Complete Now →
          </Link>
        </div>
      )}

      {/* Profile snapshot */}
      {profileComplete && (
        <div className="bg-white/5 border border-white/10 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-white">My Profile</h2>
            <Link href="/my-profile" className="text-xs text-ocean-400 hover:text-ocean-300">Edit →</Link>
          </div>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-ocean-600 flex items-center justify-center text-xl font-black text-white">
              {user?.name?.[0]}
            </div>
            <div>
              <p className="font-bold text-white">{user?.name}</p>
              <p className="text-sm text-ocean-300">
                {profile.primarySport}
                {profile.position ? ` · ${profile.position}` : ''}
              </p>
              <p className="text-xs text-white/40 mt-0.5">
                {profile.city ? `📍 ${profile.city}` : ''}
                {profile.age ? ` · ${profile.age}y` : ''}
              </p>
            </div>
            {profile.sorRating > 0 && (
              <div className="ml-auto text-right">
                <p className="text-xs text-white/40">SOR Rating</p>
                <p className="text-2xl font-black text-gold">{profile.sorRating.toFixed(0)}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Stats quick view */}
      {profile?.stats && Object.keys(profile.stats).length > 0 && (
        <div className="bg-white/5 border border-white/10 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-white">My Stats</h2>
            <Link href="/my-stats" className="text-xs text-ocean-400 hover:text-ocean-300">Full stats →</Link>
          </div>
          <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
            {Object.entries(profile.stats as Record<string, any>).slice(0, 6).map(([key, val]) => (
              <div key={key} className="text-center">
                <p className="text-xl font-black text-white">{val}</p>
                <p className="text-xs text-white/40 capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Open tournaments */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-white/50 uppercase tracking-wider">Tournaments Open for Registration</h2>
          <Link href="/tournaments" className="text-xs text-ocean-400 hover:text-ocean-300">Browse all →</Link>
        </div>
        <div className="space-y-2">
          {openTournaments.slice(0, 4).map((t: any) => (
            <Link key={t.id} href={`/tournaments/${t.id}`}
              className="flex items-center justify-between bg-white/5 hover:bg-white/8 border border-white/10 rounded-xl px-5 py-3 transition-colors">
              <div>
                <p className="font-semibold text-white text-sm">{t.name}</p>
                <p className="text-xs text-white/40">{t.sport} · {t.city}</p>
              </div>
              <span className="text-xs bg-ocean-500/10 text-ocean-400 px-2 py-0.5 rounded-full">Open</span>
            </Link>
          ))}
          {openTournaments.length === 0 && (
            <div className="text-center py-8 border border-white/5 rounded-xl text-white/30 text-sm">
              No tournaments open right now — check back soon
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
