'use client';

import { use, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuctionSocket } from '@/hooks/use-auction-socket';
import { useAuctionStore } from '@/store/auction-store';
import { PlayerCard } from '@/components/auction/PlayerCard';
import { AuctionTimer } from '@/components/auction/AuctionTimer';
import { PurseBar } from '@/components/auction/PurseBar';

export default function LiveSpectatorPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);

  const { data, isLoading } = useQuery({
    queryKey: ['public-auction', code],
    queryFn: () => api.get(`/public/auction/${code}/live`).then((r) => r.data.data),
    refetchInterval: 10000, // poll as fallback
  });

  const liveState = useAuctionStore((s) => s.liveState);
  const storeTeams = useAuctionStore(s => s.teams);
  const auctionId = data?.auction?.id;

  // Connect socket once we have the auction id
  useAuctionSocket(auctionId ?? '');

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white">
        <p>Loading auction…</p>
      </div>
    );
  }

  const teams = storeTeams.length > 0 ? storeTeams : (data?.teams ?? []);
  const player = liveState?.currentPlayer ?? data?.currentPlayer;
  const topBid = liveState?.currentHighBid ?? data?.topBid?.amount;
  const topTeamName = liveState?.currentHighTeamName ?? data?.topBid?.team?.name;
  const settings = liveState?.settings as any;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-ocean-950 to-slate-900 text-white px-6 py-8">
      {/* Header */}
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-black">{data?.auction?.name}</h1>
            <p className="text-ocean-300 text-sm">
              🔴 Live Auction · {data?.auction?.mode === 'TRIAL' ? '⚠️ TRIAL MODE' : '✅ OFFICIAL'}
            </p>
          </div>
          <div className="text-xs bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white/50">
            Public Spectator View
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Player */}
          <div className="lg:col-span-2">
            {player ? (
              <div className="space-y-6">
                <PlayerCard
                  player={player}
                  topBid={topBid}
                  topTeamName={topTeamName}
                  currencyUnit={settings?.currencyUnit ?? '₹'}
                />
                <div className="flex justify-center">
                  <AuctionTimer totalSeconds={settings?.bidTimerSeconds ?? 30} />
                </div>
              </div>
            ) : (
              <div className="bg-white/5 border border-white/10 rounded-2xl p-20 text-center">
                <div className="text-6xl mb-4">⏳</div>
                <p className="text-white/50">Waiting for next player…</p>
              </div>
            )}
          </div>

          {/* Purses */}
          <div>
            <PurseBar
              teams={teams}
              currencyUnit={settings?.currencyUnit ?? '₹'}
              currentBiddingTeamId={liveState?.currentHighTeamId}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
