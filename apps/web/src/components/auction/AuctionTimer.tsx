'use client';

import { useAuctionStore } from '@/store/auction-store';

export function AuctionTimer({ totalSeconds = 30 }: { totalSeconds?: number }) {
  const remaining = useAuctionStore((s) => s.timerRemaining);

  const pct = Math.max(0, (remaining / totalSeconds) * 100);
  const color =
    remaining > totalSeconds * 0.5
      ? 'text-green-400 stroke-green-400'
      : remaining > totalSeconds * 0.25
        ? 'text-yellow-400 stroke-yellow-400'
        : 'text-red-500 stroke-red-500';

  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div className="relative flex items-center justify-center w-32 h-32">
      <svg className="w-32 h-32 -rotate-90" viewBox="0 0 110 110">
        <circle cx="55" cy="55" r={radius} strokeWidth="6" fill="none" className="stroke-white/10" />
        <circle
          cx="55"
          cy="55"
          r={radius}
          strokeWidth="6"
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className={`transition-all duration-1000 ${color}`}
        />
      </svg>
      <div className={`absolute text-3xl font-black tabular-nums ${color}`}>
        {remaining}
      </div>
    </div>
  );
}
