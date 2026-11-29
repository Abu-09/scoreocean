'use client';

import { use, useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuctionSocket } from '@/hooks/use-auction-socket';
import { useAuctionStore } from '@/store/auction-store';
import { PlayerCard } from '@/components/auction/PlayerCard';
import { AuctionTimer } from '@/components/auction/AuctionTimer';
import { PurseBar } from '@/components/auction/PurseBar';
import { SOCKET_EVENTS } from '@scoreocean/shared';
import { connectSocket } from '@/lib/socket';

export default function AuctionLivePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const { placeBid, nextPlayer, confirmSold, confirmUnsold } = useAuctionSocket(id);
  const liveState  = useAuctionStore(s => s.liveState);
  const timer      = useAuctionStore(s => s.timerRemaining);
  const storeTeams = useAuctionStore(s => s.teams);

  const [recentEvents, setRecentEvents] = useState<{ text: string; time: string }[]>([]);
  const [copyDone, setCopyDone]         = useState(false);
  const [bidTeamId, setBidTeamId]       = useState('');

  // Fetch full auction data
  const { data: auction } = useQuery({
    queryKey: ['auction', id],
    queryFn: () => api.get(`/auctions/${id}`).then(r => r.data.data),
  });

  // Fetch queue
  const { data: queue = [], refetch: refetchQueue } = useQuery({
    queryKey: ['queue', id],
    queryFn: () => api.get(`/queue?auctionId=${id}`).then(r => r.data.data),
  });

  // Fetch players list (for manual selection)
  const { data: allPlayers = [] } = useQuery({
    queryKey: ['players', id],
    queryFn: () => api.get(`/players?auctionId=${id}&status=AVAILABLE`).then(r => r.data.data),
  });

  const settings = (liveState?.settings ?? auction?.settings) as any;
  // Teams: prefer live store (updated via PURSE_UPDATE), fallback to auction REST data
  const teams    = storeTeams.length > 0 ? storeTeams : (auction?.teams ?? []) as any[];
  const player   = liveState?.currentPlayer;

  // Set default bid team when teams load
  useEffect(() => {
    if (teams.length > 0 && !bidTeamId) setBidTeamId(teams[0].id);
  }, [teams, bidTeamId]);

  // Listen for sold/unsold events to refresh queue + players
  useEffect(() => {
    const socket = connectSocket();
    const addEvent = (text: string) => {
      const time = new Date().toLocaleTimeString();
      setRecentEvents(prev => [{ text, time }, ...prev.slice(0, 9)]);
    };

    socket.on(SOCKET_EVENTS.PLAYER_SOLD, (data: any) => {
      addEvent(`✅ ${data.teamName} won a player for ₹${data.amount?.toLocaleString()}`);
      qc.invalidateQueries({ queryKey: ['players', id] });
      qc.invalidateQueries({ queryKey: ['queue', id] });
      refetchQueue();
    });
    socket.on(SOCKET_EVENTS.PLAYER_UNSOLD, () => {
      addEvent('❌ Player went unsold');
      refetchQueue();
    });
    socket.on(SOCKET_EVENTS.PLAYER_NOMINATED, (data: any) => {
      addEvent(`🔨 On auction: ${data.player?.name}`);
    });
    socket.on(SOCKET_EVENTS.BID_UPDATE, (data: any) => {
      addEvent(`💰 ${data.teamName} bid ₹${data.amount?.toLocaleString()}`);
    });

    return () => {
      socket.off(SOCKET_EVENTS.PLAYER_SOLD);
      socket.off(SOCKET_EVENTS.PLAYER_UNSOLD);
      socket.off(SOCKET_EVENTS.PLAYER_NOMINATED);
      socket.off(SOCKET_EVENTS.BID_UPDATE);
    };
  }, [id, qc, refetchQueue]);

  async function buildQueue(method: 'SEQUENTIAL' | 'RANDOM') {
    await api.post('/queue/build', { auctionId: id, method });
    refetchQueue();
  }

  function copySpectatorLink() {
    navigator.clipboard.writeText(`${window.location.origin}/live/${auction?.publicCode}`);
    setCopyDone(true);
    setTimeout(() => setCopyDone(false), 2000);
  }

  const pendingQueue = (queue as any[]).filter((q: any) => !q.completed);
  const doneQueue    = (queue as any[]).filter((q: any) => q.completed);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-ocean-950 to-slate-900 text-white flex flex-col">

      {/* ── Header ── */}
      <header className="border-b border-white/10 px-6 py-3 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <a href="/auctions" className="text-white/40 hover:text-white text-sm shrink-0">← Back</a>
          <div className="min-w-0">
            <h1 className="text-base font-black truncate">{auction?.name ?? 'Auction'}</h1>
            <p className="text-xs text-ocean-300 truncate">
              {auction?.tournament?.name} ·{' '}
              <span className={auction?.mode === 'TRIAL' ? 'text-yellow-400 font-semibold' : 'text-green-400 font-semibold'}>
                {auction?.mode} MODE
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className={`text-xs font-semibold px-3 py-1 rounded-full border ${
            (liveState?.status ?? auction?.status) === 'ACTIVE'
              ? 'bg-green-500/20 text-green-400 border-green-500/30'
              : 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
          }`}>
            {liveState?.status ?? auction?.status ?? 'DRAFT'}
          </span>
          <button
            onClick={copySpectatorLink}
            className="text-xs bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-full transition-colors"
          >
            {copyDone ? '✅ Copied!' : '📋 Share Link'}
          </button>
          <a
            href={`/overlay/${auction?.publicCode}`}
            target="_blank"
            className="text-xs bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-full transition-colors"
          >
            📺 OBS Overlay
          </a>
        </div>
      </header>

      {/* ── 3-column layout ── */}
      <div className="flex flex-1 overflow-hidden">

        {/* ── LEFT: Queue ── */}
        <aside className="w-64 border-r border-white/10 flex flex-col p-4 gap-3 overflow-y-auto shrink-0">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold text-white/50 uppercase tracking-wider">
              Queue ({pendingQueue.length} left)
            </h2>
          </div>

          {/* Build queue buttons */}
          {(queue as any[]).length === 0 && (
            <div className="space-y-2">
              <p className="text-xs text-white/30">No queue built yet.</p>
              <button onClick={() => buildQueue('SEQUENTIAL')}
                className="w-full text-xs bg-ocean-600/40 hover:bg-ocean-600/60 text-ocean-300 border border-ocean-500/20 py-2 rounded-lg transition-colors">
                📋 Build Sequential
              </button>
              <button onClick={() => buildQueue('RANDOM')}
                className="w-full text-xs bg-purple-600/40 hover:bg-purple-600/60 text-purple-300 border border-purple-500/20 py-2 rounded-lg transition-colors">
                🎲 Random Shuffle
              </button>
            </div>
          )}

          {(queue as any[]).length > 0 && (
            <button onClick={() => buildQueue('RANDOM')}
              className="text-xs text-white/30 hover:text-white/60 transition-colors text-left">
              🔄 Rebuild queue
            </button>
          )}

          {/* Queue items */}
          <div className="space-y-1">
            {pendingQueue.map((entry: any, i: number) => {
              const isCurrentPlayer = entry.player?.id === (player as any)?.playerId;
              return (
                <button
                  key={entry.id}
                  onClick={() => nextPlayer(entry.player?.id)}
                  className={`w-full text-left flex items-center gap-2 px-3 py-2 rounded-lg text-xs transition-colors ${
                    isCurrentPlayer
                      ? 'bg-gold/20 border border-yellow-400/40 text-yellow-300'
                      : 'bg-white/5 hover:bg-white/10 border border-white/5 text-white/70'
                  }`}
                >
                  <span className="text-white/30 w-4 shrink-0">{i + 1}</span>
                  <div
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: entry.player?.category?.color ?? '#888' }}
                  />
                  <span className="truncate">{entry.player?.name}</span>
                  {isCurrentPlayer && <span className="ml-auto text-yellow-400 shrink-0">▶</span>}
                </button>
              );
            })}
          </div>

          {doneQueue.length > 0 && (
            <div className="border-t border-white/10 pt-2">
              <p className="text-xs text-white/30 mb-1">{doneQueue.length} done</p>
              {doneQueue.slice(-3).map((entry: any) => (
                <div key={entry.id} className="text-xs text-white/20 py-0.5 line-through truncate px-1">
                  {entry.player?.name}
                </div>
              ))}
            </div>
          )}

          {/* Event log */}
          {recentEvents.length > 0 && (
            <div className="border-t border-white/10 pt-3 space-y-1">
              <p className="text-xs text-white/30 uppercase tracking-wider font-bold">Recent</p>
              {recentEvents.slice(0, 5).map((e, i) => (
                <div key={i} className="text-xs text-white/50 leading-tight">
                  <span className="text-white/20 mr-1">{e.time}</span>{e.text}
                </div>
              ))}
            </div>
          )}
        </aside>

        {/* ── CENTER: Player on auction ── */}
        <main className="flex-1 flex flex-col items-center justify-start p-6 gap-6 overflow-y-auto">

          {player ? (
            <>
              <div className="w-full max-w-sm">
                <PlayerCard
                  player={player}
                  topBid={liveState?.currentHighBid}
                  topTeamName={liveState?.currentHighTeamName ?? undefined}
                  currencyUnit={settings?.currencyUnit}
                />
              </div>
              <AuctionTimer totalSeconds={settings?.bidTimerSeconds ?? 30} />
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center w-full">
              <div className="bg-white/5 border border-white/10 rounded-2xl p-16 text-center w-full max-w-md">
                <div className="text-6xl mb-4">🔨</div>
                <p className="text-white/50 mb-2">Waiting for next player…</p>
                {pendingQueue.length > 0 ? (
                  <p className="text-xs text-ocean-300">
                    {pendingQueue.length} players in queue — click ⏭ Next Player
                  </p>
                ) : (allPlayers as any[]).length > 0 ? (
                  <p className="text-xs text-ocean-300">
                    {(allPlayers as any[]).length} players available — click ⏭ Next Player to start
                  </p>
                ) : (
                  <p className="text-xs text-white/30">No players registered yet</p>
                )}
              </div>
            </div>
          )}

          {/* ── Auctioneer controls ── */}
          <div className="w-full max-w-sm space-y-3">
            {/* Primary controls */}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => nextPlayer()}
                className="bg-ocean-600 hover:bg-ocean-500 text-white font-bold py-3 rounded-xl transition-colors text-sm flex items-center justify-center gap-2"
              >
                ⏭ Next Player
              </button>
              <button
                onClick={() => confirmSold()}
                disabled={!liveState?.currentHighTeamId}
                className="bg-green-600 hover:bg-green-500 disabled:opacity-30 text-white font-bold py-3 rounded-xl transition-colors text-sm"
              >
                ✅ Confirm Sold
              </button>
            </div>

            <button
              onClick={() => confirmUnsold()}
              disabled={!player}
              className="w-full bg-red-700/70 hover:bg-red-700 disabled:opacity-30 text-white font-bold py-2.5 rounded-xl transition-colors text-sm"
            >
              ❌ Mark Unsold
            </button>

            {/* Manual bid for testing */}
            <div className="bg-white/5 border border-white/10 rounded-xl p-3 space-y-2">
              <p className="text-xs text-white/40 font-semibold">Test Bid (Dev)</p>
              <div className="flex gap-2">
                <select
                  value={bidTeamId}
                  onChange={e => setBidTeamId(e.target.value)}
                  className="flex-1 bg-slate-800 border border-white/20 text-white rounded-lg px-2 py-1.5 text-xs focus:outline-none"
                >
                  {teams.map((t: any) => <option key={t.id} value={t.id}>{t.shortName ?? t.name}</option>)}
                </select>
                <button
                  onClick={() => placeBid(
                    bidTeamId || teams[0]?.id,
                    (liveState?.currentHighBid ?? player?.baseBid ?? 0) + (settings?.bidIncrement ?? 10000),
                  )}
                  disabled={!player || !bidTeamId}
                  className="bg-gold/70 hover:bg-gold disabled:opacity-30 text-black text-xs font-bold px-4 py-1.5 rounded-lg transition-colors"
                >
                  💰 Bid
                </button>
              </div>
            </div>
          </div>
        </main>

        {/* ── RIGHT: Purses ── */}
        <aside className="w-72 border-l border-white/10 flex flex-col p-4 gap-4 overflow-y-auto shrink-0">
          <PurseBar
            teams={teams}
            currencyUnit={settings?.currencyUnit}
            currentBiddingTeamId={liveState?.currentHighTeamId}
          />

          {/* Bid history for current player */}
          {player && (
            <div className="bg-white/5 border border-white/10 rounded-xl p-3">
              <p className="text-xs font-bold text-white/50 uppercase tracking-wider mb-2">Bid History</p>
              {recentEvents.filter(e => e.text.startsWith('💰')).slice(0, 5).length === 0 ? (
                <p className="text-xs text-white/30">No bids yet</p>
              ) : (
                recentEvents.filter(e => e.text.startsWith('💰')).slice(0, 5).map((e, i) => (
                  <div key={i} className="text-xs text-white/60 py-0.5 border-b border-white/5 last:border-0">
                    {e.text}
                  </div>
                ))
              )}
            </div>
          )}

          {/* Quick stats */}
          <div className="bg-white/5 border border-white/10 rounded-xl p-3 space-y-2">
            <p className="text-xs font-bold text-white/50 uppercase tracking-wider">Session</p>
            {[
              ['Available', (allPlayers as any[]).length],
              ['In Queue',  pendingQueue.length],
              ['Done',      doneQueue.length],
            ].map(([label, val]) => (
              <div key={label as string} className="flex justify-between text-xs">
                <span className="text-white/40">{label}</span>
                <span className="text-white font-semibold">{val}</span>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
