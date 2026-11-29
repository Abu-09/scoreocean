'use client';

import { use } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuctionSocket } from '@/hooks/use-auction-socket';
import { useAuctionStore } from '@/store/auction-store';
import Image from 'next/image';

/**
 * Overlay page — designed for OBS/streaming capture
 * Transparent background, broadcast scoreboard aesthetic
 */
export default function OverlayPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);

  const { data } = useQuery({
    queryKey: ['public-overlay', code],
    queryFn: () => api.get(`/public/auction/${code}/live`).then((r) => r.data.data),
    refetchInterval: 15000,
  });

  const liveState = useAuctionStore((s) => s.liveState);
  const timer = useAuctionStore((s) => s.timerRemaining);
  const storeTeams = useAuctionStore(s => s.teams);
  const auctionId = data?.auction?.id;
  useAuctionSocket(auctionId ?? '');

  const player = liveState?.currentPlayer ?? data?.currentPlayer;
  const topBid = liveState?.currentHighBid ?? data?.topBid?.amount;
  const topTeam = liveState?.currentHighTeamName ?? data?.topBid?.team?.name;
  const settings = liveState?.settings as any;
  const currency = settings?.currencyUnit ?? '₹';
  const teams = storeTeams.length > 0 ? storeTeams : (data?.teams ?? []);

  const timerColor =
    timer > 15 ? '#22c55e' : timer > 7 ? '#eab308' : '#ef4444';

  return (
    <div
      className="w-full h-screen overflow-hidden"
      style={{ background: 'transparent' }}
    >
      {player ? (
        <div
          className="absolute bottom-0 left-0 right-0"
          style={{
            background: 'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.9) 30%, rgba(5,48,76,0.97) 100%)',
          }}
        >
          <div className="flex items-end gap-6 px-8 py-6">
            {/* Player photo */}
            <div className="relative w-24 h-24 rounded-xl overflow-hidden border-2 flex-shrink-0"
              style={{ borderColor: player.categoryColor }}>
              {player.photo ? (
                <Image src={player.photo} alt={player.name} fill className="object-cover" />
              ) : (
                <div className="w-full h-full bg-slate-800 flex items-center justify-center text-3xl font-black text-white/30">
                  {player.name[0]}
                </div>
              )}
            </div>

            {/* Player info */}
            <div className="flex-1">
              {/* Category */}
              <span
                className="inline-block text-xs font-black uppercase tracking-wider px-2 py-0.5 rounded mb-1"
                style={{ backgroundColor: player.categoryColor, color: '#000' }}
              >
                {player.categoryName}
              </span>
              <h2 className="text-3xl font-black text-white leading-tight">{player.name}</h2>
              <p className="text-ocean-300 text-sm">{player.role} {player.country && `· ${player.country}`}</p>
            </div>

            {/* Current bid */}
            <div className="text-right flex-shrink-0">
              <p className="text-xs text-white/50 uppercase tracking-wider">Current Bid</p>
              <p className="text-4xl font-black text-yellow-400">
                {currency}{(topBid ?? player.baseBid).toLocaleString()}
              </p>
              {topTeam && <p className="text-ocean-300 text-sm font-semibold">{topTeam}</p>}
            </div>

            {/* Timer */}
            <div
              className="w-16 h-16 rounded-full border-4 flex items-center justify-center flex-shrink-0 text-2xl font-black"
              style={{ borderColor: timerColor, color: timerColor }}
            >
              {timer}
            </div>
          </div>

          {/* Teams bar */}
          <div className="flex border-t border-white/10">
            {(teams).map((team: any) => {
              const pct = team.purseTotal > 0 ? (team.purseRemaining / team.purseTotal) * 100 : 0;
              return (
                <div key={team.id} className="flex-1 px-3 py-2 border-r border-white/5 last:border-0">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white truncate">{team.shortName || team.name}</span>
                    <span className="text-xs text-white/60">{team.playerCount}p</span>
                  </div>
                  <div className="mt-1 h-1 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: team.color || '#01AAF0' }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="absolute bottom-0 left-0 right-0 bg-black/80 px-8 py-4 text-center">
          <p className="text-white/40 text-sm">⏳ Waiting for next player…</p>
        </div>
      )}
    </div>
  );
}
