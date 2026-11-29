'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { api } from '@/lib/api';
import Link from 'next/link';
import { SPORTS } from '@scoreocean/shared';

export default function NewTournamentPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: '', description: '', sport: 'Cricket', format: 'LEAGUE',
    venue: '', city: '', state: '',
    startDate: '', endDate: '', registrationDeadline: '',
    maxTeams: '', registrationFee: '0', prizePool: '0', currencyUnit: '₹',
    rules: '',
  });
  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: (data: any) => api.post('/tournaments', data),
    onSuccess: () => router.push('/tournaments'),
    onError: (e: any) => setError(e.response?.data?.error?.message ?? 'Failed to create'),
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    mutation.mutate({
      ...form,
      maxTeams: form.maxTeams ? parseInt(form.maxTeams) : undefined,
      registrationFee: parseFloat(form.registrationFee),
      prizePool: parseFloat(form.prizePool),
    });
  }

  const field = (label: string, key: string, type = 'text', placeholder = '') => (
    <div>
      <label className="block text-xs font-medium text-ocean-200 mb-1.5">{label}</label>
      <input
        type={type} placeholder={placeholder}
        value={(form as any)[key]}
        onChange={e => setForm({ ...form, [key]: e.target.value })}
        className="w-full bg-white/5 border border-white/20 text-white placeholder:text-white/30 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-ocean-500"
      />
    </div>
  );

  return (
    <div className="p-6 max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/tournaments" className="text-white/40 hover:text-white text-sm">← Tournaments</Link>
        <span className="text-white/20">/</span>
        <span className="text-white text-sm">New Tournament</span>
      </div>
      <h1 className="text-2xl font-black text-white mb-6">Create Tournament</h1>

      {error && <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3 rounded-lg mb-4">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-5">
        {field('Tournament Name *', 'name', 'text', 'Score Ocean Premier League 2026')}

        <div>
          <label className="block text-xs font-medium text-ocean-200 mb-1.5">Description</label>
          <textarea
            value={form.description}
            onChange={e => setForm({ ...form, description: e.target.value })}
            rows={3}
            className="w-full bg-white/5 border border-white/20 text-white placeholder:text-white/30 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-ocean-500 resize-none"
            placeholder="Short description of the tournament..."
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-ocean-200 mb-1.5">Sport *</label>
            <select value={form.sport} onChange={e => setForm({ ...form, sport: e.target.value })}
              className="w-full bg-slate-800 border border-white/20 text-white rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-ocean-500">
              {SPORTS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-ocean-200 mb-1.5">Format *</label>
            <select value={form.format} onChange={e => setForm({ ...form, format: e.target.value })}
              className="w-full bg-slate-800 border border-white/20 text-white rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-ocean-500">
              <option value="LEAGUE">League (Round Robin)</option>
              <option value="KNOCKOUT">Knockout</option>
              <option value="GROUP_KNOCKOUT">Group + Knockout</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          {field('City', 'city', 'text', 'Mumbai')}
          {field('State', 'state', 'text', 'Maharashtra')}
          {field('Venue', 'venue', 'text', 'Wankhede Stadium')}
        </div>

        <div className="grid grid-cols-3 gap-4">
          {field('Start Date', 'startDate', 'date')}
          {field('End Date', 'endDate', 'date')}
          {field('Reg. Deadline', 'registrationDeadline', 'date')}
        </div>

        <div className="grid grid-cols-3 gap-4">
          {field('Max Teams', 'maxTeams', 'number', '16')}
          <div>
            <label className="block text-xs font-medium text-ocean-200 mb-1.5">Currency</label>
            <select value={form.currencyUnit} onChange={e => setForm({ ...form, currencyUnit: e.target.value })}
              className="w-full bg-slate-800 border border-white/20 text-white rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-ocean-500">
              {['₹', '$', '€', '£', 'Pts'].map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          {field('Registration Fee', 'registrationFee', 'number', '0')}
        </div>

        {field('Prize Pool', 'prizePool', 'number', '500000')}

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={mutation.isPending}
            className="bg-ocean-500 hover:bg-ocean-400 disabled:opacity-50 text-white font-semibold px-6 py-2.5 rounded-lg transition-colors text-sm"
          >
            {mutation.isPending ? 'Creating...' : 'Create Tournament'}
          </button>
          <Link href="/tournaments" className="text-white/40 hover:text-white px-4 py-2.5 text-sm transition-colors">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
