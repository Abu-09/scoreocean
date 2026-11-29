'use client';

import { use, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import Link from 'next/link';

export default function AuctionQueuePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const [building, setBuilding] = useState(false);

  const { data: auction } = useQuery({
    queryKey: ['auction', id],
    queryFn: () => api.get(`/auctions/${id}`).then(r => r.data.data),
  });

  const { data: queue = [], isLoading } = useQuery({
    queryKey: ['queue', id],
    queryFn: () => api.get(`/queue?auctionId=${id}`).then(r => r.data.data),
  });

  const buildMutation = useMutation({
    mutationFn: (method: string) => api.post('/queue/build', { auctionId: id, method }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['queue', id] }); setBuilding(false); },
  });

  const removeMutation = useMutation({
    mutationFn: (qid: string) => api.delete(`/queue/${qid}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['queue', id] }),
  });

  const settings = auction?.settings as any;
  const totalPlayers = auction?._count?.players ?? 0;
  const queuedCount  = (queue as any[]).length;
  const doneCount    = (queue as any[]).filter((q: any) => q.completed).length;

  return (
    <div className="p-6 space-y-6 max-w-3xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Link href={`/auctions/${id}`} className="text-white/40 hover:text-white text-sm">
            ← {auction?.name ?? 'Auction'}
          </Link>
          <h1 className="text-2xl font-black text-white mt-1">Auction Queue</h1>
          <p className="text-white/40 text-sm">
            {queuedCount} queued · {doneCount} done · {totalPlayers - queuedCount} not queued
          </p>
        </div>
        <Link
          href={`/auction/${id}`}
          target="_blank"
          className="bg-gold/80 hover:bg-gold text-black text-sm font-bold px-4 py-2 rounded-lg transition-colors"
        >
          🔨 Go Live
        </Link>
      </div>

      {/* Build queue controls */}
      <div className="bg-white/5 border border-white/10 rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-bold text-white">Build Queue</h2>
        <p className="text-xs text-white/50">
          This will replace the current queue with all {totalPlayers} available players.
        </p>
        <div className="flex gap-3">
          <button
            onClick={() => buildMutation.mutate('SEQUENTIAL')}
            disabled={buildMutation.isPending}
            className="bg-ocean-600 hover:bg-ocean-500 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
          >
            {buildMutation.isPending ? 'Building…' : '📋 Sequential (by category)'}
          </button>
          <button
            onClick={() => buildMutation.mutate('RANDOM')}
            disabled={buildMutation.isPending}
            className="bg-purple-700 hover:bg-purple-600 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
          >
            🎲 Random Shuffle
          </button>
        </div>
        {buildMutation.isError && (
          <p className="text-xs text-red-400">
            {(buildMutation.error as any)?.response?.data?.error?.message ?? 'Failed to build queue'}
          </p>
        )}
      </div>

      {/* Queue list */}
      {isLoading ? (
        <div className="text-white/40 text-sm">Loading queue…</div>
      ) : (queue as any[]).length === 0 ? (
        <div className="text-center py-16 border border-white/5 rounded-2xl">
          <div className="text-5xl mb-3">📋</div>
          <p className="text-white/40 text-sm">Queue is empty</p>
          <p className="text-white/20 text-xs mt-1">
            Click &quot;Sequential&quot; or &quot;Random Shuffle&quot; to build it
          </p>
        </div>
      ) : (
        <div className="space-y-1">
          {(queue as any[]).map((entry: any, idx: number) => {
            const p = entry.player;
            return (
              <div
                key={entry.id}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-colors ${
                  entry.completed
                    ? 'bg-white/[0.02] border-white/5 opacity-50'
                    : 'bg-white/5 border-white/10 hover:bg-white/8'
                }`}
              >
                {/* Position */}
                <span className="text-xs font-mono text-white/30 w-6 text-center shrink-0">
                  {entry.completed ? '✓' : idx + 1}
                </span>

                {/* Category dot */}
                <div
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: p?.category?.color ?? '#888' }}
                />

                {/* Player info */}
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-semibold leading-tight ${entry.completed ? 'line-through text-white/40' : 'text-white'}`}>
                    {p?.name}
                  </p>
                  <p className="text-xs text-white/40">
                    {p?.category?.name ?? 'No category'} · {p?.role ?? '—'} · {p?.country ?? '—'}
                    {p?.isOverseas ? ' 🌍' : ''}
                  </p>
                </div>

                {/* Base bid */}
                <span className="text-xs text-white/50 font-mono shrink-0">
                  {settings?.currencyUnit ?? '₹'}
                  {(p?.baseBid ?? p?.category?.baseBid ?? 0).toLocaleString()}
                </span>

                {/* Remove */}
                {!entry.completed && (
                  <button
                    onClick={() => removeMutation.mutate(entry.id)}
                    className="text-white/20 hover:text-red-400 transition-colors text-xs shrink-0"
                  >
                    ✕
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
