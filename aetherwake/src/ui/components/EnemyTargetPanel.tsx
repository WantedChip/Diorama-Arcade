import React from 'react';
import { HUDSnapshot } from '../../types/game';
import { Eye, Cloud, ShieldAlert, Target } from 'lucide-react';

interface EnemyTargetPanelProps {
  enemy: HUDSnapshot['enemy'];
}

export const EnemyTargetPanel: React.FC<EnemyTargetPanelProps> = ({ enemy }) => {
  const hullRatio = Math.max(0, enemy.hull / enemy.maxHull);
  const hullPercent = Math.round(hullRatio * 100);

  return (
    <div className="bg-slate-900/85 backdrop-blur-md border border-slate-700/70 rounded-xl p-3 shadow-2xl text-slate-200 select-none w-72">
      {/* Header with Name & Doctrine */}
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-1.5">
          <Target className="w-4 h-4 text-rose-500" />
          <span className="font-serif font-bold text-sm text-slate-100 tracking-wide">
            {enemy.name}
          </span>
        </div>
        <span
          className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-bold tracking-wider ${
            enemy.doctrine === 'duelist'
              ? 'bg-amber-950/80 text-amber-300 border border-amber-600/40'
              : 'bg-rose-950/80 text-rose-300 border border-rose-600/40'
          }`}
        >
          {enemy.doctrine === 'duelist' ? 'Sniper / Duelist' : 'Ram / Boarder'}
        </span>
      </div>

      {/* Target Hull Bar */}
      <div className="mb-2">
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-1">
          <span>TARGET HULL</span>
          <span className="text-rose-400 font-bold">
            {Math.round(enemy.hull)} / {enemy.maxHull} ({hullPercent}%)
          </span>
        </div>
        <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800 p-0.5">
          <div
            className="h-full bg-rose-500 rounded-full transition-all duration-150"
            style={{ width: `${hullPercent}%` }}
          />
        </div>
      </div>

      {/* Target Status Row */}
      <div className="flex items-center justify-between text-[10px] font-mono bg-slate-950/60 rounded px-2 py-1 border border-slate-800/80">
        <div className="flex items-center gap-1 text-slate-400">
          <span>RANGE:</span>
          <span className="text-amber-300 font-bold">{Math.round(enemy.distance)}m</span>
        </div>

        {/* Line of sight indicator */}
        <div className="flex items-center gap-1">
          {enemy.inCloud ? (
            <span className="flex items-center gap-1 text-sky-400">
              <Cloud className="w-3 h-3" /> CLOUD COVER
            </span>
          ) : !enemy.hasLineOfSight ? (
            <span className="flex items-center gap-1 text-amber-400">
              <ShieldAlert className="w-3 h-3" /> BEHIND COVER
            </span>
          ) : (
            <span className="flex items-center gap-1 text-emerald-400">
              <Eye className="w-3 h-3" /> IN SIGHT
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
