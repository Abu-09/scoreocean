'use client';

import { use, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';
import { SPORTS, SPORT_ROLES } from '@scoreocean/shared';
import Link from 'next/link';

const CRICKET_STAT_LABELS: Record<string, string> = {
  matches: 'Matches', runs: 'Runs', average: 'Average', strikeRate: 'Strike Rate',
  wickets: 'Wickets', economy: 'Economy', catches: 'Catches', halfCenturies: '50s', centuries: '100s',
};

const FOOTBALL_STAT_LABELS: Record<string, string> = {
  matches: 'Matches', goals: 'Goals', assists: 'Assists',
  yellowCards: 'Yellow', redCards: 'Red', cleanSheets: 'Clean Sheets',
};

const STAT_LABELS: Record<string, Record<string, string>> = {
  Cricket: CRICKET_STAT_LABELS,
  Football: FOOTBALL_STAT_LABELS,
};

export default function PlayerProfilePage({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = use(params);
  const qc = useQueryClient();
  const { user: me } = useAuthStore();
  const isOwnProfile = me?.id === userId;

  const [editing, setEditing] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['profile', userId],
    queryFn: () => api.get(`/profiles/player/${userId}`).then(r => r.data.data),
  });

  const [form, setForm] = useState<any>(null);

  function startEdit() {
    setForm({
      primarySport: data?.primarySport ?? 'Cricket',
      position:     data?.position ?? '',
      playingStyle: data?.playingStyle ?? '',
      bio:          data?.bio ?? '',
      age:          data?.age ?? '',
      gender:       data?.gender ?? '',
      city:         data?.city ?? '',
      state:        data?.state ?? '',
      country:      data?.country ?? 'India',
      jerseyNumber: data?.jerseyNumber ?? '',
      isOverseas:   data?.isOverseas ?? false,
    });
    setEditing(true);
  }

  const saveMutation = useMutation({
    mutationFn: (body: any) => api.put('/profiles/player', body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['profile', userId] }); setEditing(false); },
  });

  if (isLoading) return <div className="p-6 text-white/40">Loading profile…</div>;

  const profile = data;
  const user    = profile?.user;
  const roles   = form ? (SPORT_ROLES[form.primarySport] ?? []) : [];
  const statLabels = STAT_LABELS[profile?.primarySport ?? 'Cricket'] ?? {};
  const stats = profile?.stats as Record<string, any> ?? {};

  const inputCls = "w-full bg-white/5 border border-white/20 text-white placeholder:text-white/30 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-ocean-500";
  const selectCls = "w-full bg-slate-800 border border-white/20 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-ocean-500";

  /* ── No profile yet ── */
  if (!profile && isOwnProfile) {
    return (
      <div className="p-6 max-w-2xl">
        <div className="text-center py-16 border border-white/5 rounded-2xl">
          <div className="text-5xl mb-4">👤</div>
          <h2 className="text-lg font-bold text-white mb-2">Complete your sports profile</h2>
          <p className="text-white/40 text-sm mb-6">Build your digital sports identity — teams and scouts can discover you</p>
          <button onClick={() => { setForm({ primarySport: 'Cricket', position: '', playingStyle: '', bio: '', age: '', gender: '', city: '', state: '', country: 'India', jerseyNumber: '', isOverseas: false }); setEditing(true); }}
            className="bg-ocean-500 hover:bg-ocean-400 text-white font-semibold px-6 py-2.5 rounded-lg transition-colors text-sm">
            Create Profile
          </button>
        </div>
        {editing && form && <EditForm />}
      </div>
    );
  }

  if (!profile) {
    return <div className="p-6 text-white/40">Player profile not found.</div>;
  }

  function EditForm() {
    if (!form) return null;
    return (
      <div className="bg-white/5 border border-ocean-500/30 rounded-xl p-5 mt-6 space-y-4">
        <h3 className="text-sm font-bold text-white">Edit Profile</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-ocean-200 mb-1">Primary Sport</label>
            <select value={form.primarySport} onChange={e => setForm({ ...form, primarySport: e.target.value, position: '' })} className={selectCls}>
              {SPORTS.map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-ocean-200 mb-1">Position / Role</label>
            <select value={form.position} onChange={e => setForm({ ...form, position: e.target.value })} className={selectCls}>
              <option value="">Select…</option>
              {roles.map((r: string) => <option key={r}>{r}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-ocean-200 mb-1">Age</label>
            <input type="number" value={form.age} onChange={e => setForm({ ...form, age: e.target.value })} placeholder="25" className={inputCls} />
          </div>
          <div>
            <label className="block text-xs text-ocean-200 mb-1">Gender</label>
            <select value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })} className={selectCls}>
              <option value="">Prefer not to say</option>
              <option>Male</option><option>Female</option><option>Other</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-ocean-200 mb-1">City</label>
            <input value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} placeholder="Mumbai" className={inputCls} />
          </div>
          <div>
            <label className="block text-xs text-ocean-200 mb-1">State</label>
            <input value={form.state} onChange={e => setForm({ ...form, state: e.target.value })} placeholder="Maharashtra" className={inputCls} />
          </div>
          <div>
            <label className="block text-xs text-ocean-200 mb-1">Country</label>
            <input value={form.country} onChange={e => setForm({ ...form, country: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs text-ocean-200 mb-1">Jersey #</label>
            <input type="number" value={form.jerseyNumber} onChange={e => setForm({ ...form, jerseyNumber: e.target.value })} placeholder="18" className={inputCls} />
          </div>
          <div>
            <label className="block text-xs text-ocean-200 mb-1">Playing Style</label>
            <input value={form.playingStyle} onChange={e => setForm({ ...form, playingStyle: e.target.value })} placeholder="Right-arm fast, Aggressive batsman…" className={inputCls} />
          </div>
        </div>
        <div>
          <label className="block text-xs text-ocean-200 mb-1">Bio</label>
          <textarea value={form.bio} onChange={e => setForm({ ...form, bio: e.target.value })}
            rows={3} maxLength={1000} placeholder="Tell teams about yourself…"
            className="w-full bg-white/5 border border-white/20 text-white placeholder:text-white/30 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-ocean-500 resize-none" />
        </div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={form.isOverseas} onChange={e => setForm({ ...form, isOverseas: e.target.checked })} className="w-4 h-4 accent-ocean-500" />
          <span className="text-sm text-white/70">Available as overseas player</span>
        </label>
        <div className="flex gap-3">
          <button onClick={() => saveMutation.mutate({ ...form, age: form.age ? Number(form.age) : undefined, jerseyNumber: form.jerseyNumber ? Number(form.jerseyNumber) : undefined })}
            disabled={saveMutation.isPending}
            className="bg-ocean-500 hover:bg-ocean-400 disabled:opacity-50 text-white text-sm font-semibold px-5 py-2 rounded-lg transition-colors">
            {saveMutation.isPending ? 'Saving…' : 'Save Profile'}
          </button>
          <button onClick={() => setEditing(false)} className="text-white/40 hover:text-white text-sm px-4 py-2 transition-colors">Cancel</button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-3xl space-y-6">
      {/* Profile card */}
      <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-white/10 rounded-2xl overflow-hidden">
        {/* Banner */}
        <div className="h-16 bg-gradient-to-r from-ocean-800 to-ocean-600" />
        <div className="px-6 pb-6">
          <div className="flex items-end gap-4 -mt-8 mb-4">
            <div className="w-16 h-16 rounded-full bg-ocean-600 border-4 border-slate-800 flex items-center justify-center text-2xl font-black text-white shrink-0">
              {user?.name?.[0]?.toUpperCase() ?? '?'}
            </div>
            <div className="pb-1 flex-1">
              <h1 className="text-xl font-black text-white">{user?.name}</h1>
              <p className="text-ocean-300 text-sm">
                {profile.primarySport}
                {profile.position ? ` · ${profile.position}` : ''}
                {profile.jerseyNumber ? ` · #${profile.jerseyNumber}` : ''}
              </p>
            </div>
            {isOwnProfile && !editing && (
              <button onClick={startEdit}
                className="text-xs bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-lg transition-colors">
                ✏️ Edit
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-3 text-xs text-white/50 mb-4">
            {profile.city && <span>📍 {profile.city}{profile.state ? `, ${profile.state}` : ''}</span>}
            {profile.age && <span>🎂 {profile.age} years old</span>}
            {profile.gender && <span>{profile.gender}</span>}
            {profile.playingStyle && <span>🏏 {profile.playingStyle}</span>}
            {profile.isOverseas && <span className="text-orange-400 font-semibold">🌍 Overseas</span>}
            {profile.sorRating > 0 && (
              <span className="text-gold font-bold">⭐ SOR {profile.sorRating.toFixed(0)}</span>
            )}
          </div>

          {profile.bio && (
            <p className="text-sm text-white/60 leading-relaxed">{profile.bio}</p>
          )}
        </div>
      </div>

      {/* Stats */}
      {Object.keys(stats).length > 0 && (
        <div className="bg-white/5 border border-white/10 rounded-xl p-5">
          <h2 className="text-sm font-bold text-white mb-4">📊 Career Statistics</h2>
          <div className="grid grid-cols-3 md:grid-cols-5 gap-4">
            {Object.entries(stats).map(([key, val]) => (
              <div key={key} className="text-center">
                <p className="text-xl font-black text-white">{val}</p>
                <p className="text-xs text-white/40 mt-0.5">{statLabels[key] ?? key}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Edit form */}
      {editing && <EditForm />}
    </div>
  );
}
