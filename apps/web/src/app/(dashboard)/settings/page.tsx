'use client';

import { useState } from 'react';
import { useAuthStore } from '@/store/auth-store';

export default function SettingsPage() {
  const { user } = useAuthStore();
  const [tab, setTab] = useState<'profile' | 'account'>('profile');

  return (
    <div className="p-6 space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-black text-white">Settings</h1>
        <p className="text-white/50 text-sm">Manage your profile and account</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-white/5 p-1 rounded-lg w-fit">
        {(['profile', 'account'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium capitalize transition-colors ${
              tab === t ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white'
            }`}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <div className="bg-white/5 border border-white/10 rounded-xl p-6 space-y-5">
          <h2 className="text-sm font-bold text-white">Profile Information</h2>

          {/* Avatar */}
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-ocean-600 flex items-center justify-center text-2xl font-black text-white">
              {user?.name?.[0] ?? '?'}
            </div>
            <div>
              <p className="text-sm font-semibold text-white">{user?.name}</p>
              <p className="text-xs text-white/40">{user?.role}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-ocean-200 mb-1.5">Full Name</label>
              <input defaultValue={user?.name ?? ''} readOnly
                className="w-full bg-white/5 border border-white/20 text-white rounded-lg px-4 py-2.5 text-sm opacity-60" />
            </div>
            <div>
              <label className="block text-xs text-ocean-200 mb-1.5">Email</label>
              <input defaultValue={user?.email ?? ''} readOnly
                className="w-full bg-white/5 border border-white/20 text-white rounded-lg px-4 py-2.5 text-sm opacity-60" />
            </div>
          </div>
          <p className="text-xs text-white/30">Profile editing coming soon.</p>
        </div>
      )}

      {tab === 'account' && (
        <div className="bg-white/5 border border-white/10 rounded-xl p-6 space-y-4">
          <h2 className="text-sm font-bold text-white">Account</h2>
          <div className="space-y-3">
            <div className="flex justify-between items-center py-3 border-b border-white/10">
              <div>
                <p className="text-sm text-white">My Player Profile</p>
                <p className="text-xs text-white/40">Your public sports identity</p>
              </div>
              <a href={`/profile/${user?.id}`}
                className="text-xs text-ocean-400 hover:text-ocean-300 transition-colors">
                View / Edit →
              </a>
            </div>
            <div className="flex justify-between items-center py-3 border-b border-white/10">
              <div>
                <p className="text-sm text-white">Role</p>
                <p className="text-xs text-white/40">Your account type</p>
              </div>
              <span className="text-sm font-semibold text-ocean-400">{user?.role}</span>
            </div>
            <div className="flex justify-between items-center py-3">
              <div>
                <p className="text-sm text-white">Account ID</p>
                <p className="text-xs text-white/40 font-mono">{user?.id?.slice(0, 16)}...</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
