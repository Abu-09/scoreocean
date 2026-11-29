'use client';

import Image from 'next/image';
import type { LivePlayerSlot } from '@scoreocean/shared';

interface Props {
  player: LivePlayerSlot;
  topBid?: number;
  topTeamName?: string;
  currencyUnit?: string;
}

export function PlayerCard({ player, topBid, topTeamName, currencyUnit = '₹' }: Props) {
  return (
    <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-white/10 rounded-2xl overflow-hidden player-card-glow">
      {/* Category badge */}
      <div
        className="px-4 py-2 text-xs font-bold tracking-wider text-center uppercase"
        style={{ backgroundColor: player.categoryColor, color: '#000' }}
      >
        {player.categoryName}
      </div>

      {/* Player image */}
      <div className="flex justify-center pt-6 pb-4">
        <div className="relative w-32 h-32 rounded-full overflow-hidden border-4 border-ocean-500/50 bg-slate-700">
          {player.photo ? (
            <Image src={player.photo} alt={player.name} fill className="object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-5xl font-black text-white/20">
              {player.name[0]}
            </div>
          )}
        </div>
      </div>

      {/* Player details */}
      <div className="px-6 pb-4 text-center">
        <h2 className="text-2xl font-black text-white tracking-tight">{player.name}</h2>
        <p className="text-ocean-300 text-sm mt-1">
          {player.role}
          {player.country && <span className="ml-2 text-white/40">· {player.country}</span>}
          {player.isOverseas && (
            <span className="ml-2 bg-orange-500/20 text-orange-400 text-xs px-1.5 py-0.5 rounded">OVERSEAS</span>
          )}
        </p>
      </div>

      {/* Bid section */}
      <div className="bg-black/30 px-6 py-4">
        <div className="text-center">
          <p className="text-xs text-white/50 uppercase tracking-wider mb-1">
            {topTeamName ? 'Current Bid' : 'Base Price'}
          </p>
          <p className="text-3xl font-black text-gold animate-bid-flash">
            {currencyUnit}{(topBid ?? player.baseBid).toLocaleString()}
          </p>
          {topTeamName && (
            <p className="text-sm text-ocean-300 mt-1 font-semibold">{topTeamName}</p>
          )}
        </div>
      </div>

      {/* Stats */}
      {player.stats && Object.keys(player.stats).length > 0 && (
        <div className="grid grid-cols-3 gap-px border-t border-white/10">
          {Object.entries(player.stats)
            .slice(0, 3)
            .map(([key, val]) => (
              <div key={key} className="bg-white/5 px-3 py-3 text-center">
                <p className="text-xs text-white/40 uppercase">{key}</p>
                <p className="text-sm font-bold text-white">{val}</p>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
