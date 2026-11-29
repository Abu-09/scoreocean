'use client';

interface Team {
  id: string;
  name: string;
  shortName?: string;
  logo?: string;
  color?: string;
  purseTotal: number;
  purseRemaining: number;
  playerCount: number;
}

interface Props {
  teams: Team[];
  currencyUnit?: string;
  currentBiddingTeamId?: string | null;
}

export function PurseBar({ teams, currencyUnit = '₹', currentBiddingTeamId }: Props) {
  return (
    <div className="bg-slate-800/60 border border-white/10 rounded-xl p-4">
      <h3 className="text-xs font-semibold text-white/50 uppercase tracking-wider mb-3">Team Purses</h3>
      <div className="space-y-2.5">
        {teams.map((team) => {
          const pct = team.purseTotal > 0 ? (team.purseRemaining / team.purseTotal) * 100 : 0;
          const isActive = team.id === currentBiddingTeamId;
          return (
            <div
              key={team.id}
              className={`transition-all ${isActive ? 'ring-1 ring-gold rounded-lg p-2 -mx-2' : ''}`}
            >
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <div
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: team.color || '#01AAF0' }}
                  />
                  <span className="text-xs font-semibold text-white">
                    {team.shortName || team.name}
                    {isActive && <span className="ml-1.5 text-gold">▲</span>}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-white">
                    {currencyUnit}{(team.purseRemaining / 100000).toFixed(1)}L
                  </span>
                  <span className="text-xs text-white/30 ml-1">({team.playerCount}p)</span>
                </div>
              </div>
              <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: pct > 50 ? '#22c55e' : pct > 25 ? '#eab308' : '#ef4444',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
