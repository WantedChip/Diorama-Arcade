import React from 'react';
import { HUDSnapshot } from '../../types/game';
import { Shield, Gauge, Compass as CompassIcon, AlertTriangle } from 'lucide-react';

interface ShipStatusPanelProps {
  player: HUDSnapshot['player'];
}

export const ShipStatusPanel: React.FC<ShipStatusPanelProps> = ({ player }) => {
  const hullRatio = Math.max(0, player.hull / player.maxHull);
  const hullPercent = Math.round(hullRatio * 100);

  const hullColor =
    hullPercent > 60
      ? 'bg-emerald-500'
      : hullPercent > 30
      ? 'bg-amber-500'
      : 'bg-rose-600 animate-pulse';

  return (
    <div className="bg-slate-900/85 backdrop-blur-md border border-slate-700/70 rounded-xl p-3.5 shadow-2xl text-slate-200 w-64 select-none">
      {/* Hull Bar */}
      <div className="mb-3">
        <div className="flex items-center justify-between text-xs font-mono font-medium mb-1">
          <span className="flex items-center gap-1.5 text-slate-300">
            <Shield className="w-3.5 h-3.5 text-cyan-400" />
            HULL INTEGRITY
          </span>
          <span className="font-bold text-amber-300">
            {Math.round(player.hull)} / {player.maxHull} ({hullPercent}%)
          </span>
        </div>
        <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-700/60 p-0.5">
          <div
            className={`h-full rounded-full transition-all duration-150 ${hullColor}`}
            style={{ width: `${hullPercent}%` }}
          />
        </div>
      </div>

      {/* Engine & Speed Grid */}
      <div className="grid grid-cols-2 gap-2 text-xs font-mono">
        {/* Speed & Throttle */}
        <div className="bg-slate-950/60 rounded-lg p-2 border border-slate-800/80">
          <div className="flex items-center justify-between text-slate-400 text-[10px] mb-0.5">
            <span className="flex items-center gap-1">
              <Gauge className="w-3 h-3 text-amber-400" /> SPEED
            </span>
            <span className="text-slate-200 font-bold">{player.speed.toFixed(1)} kn</span>
          </div>
          {/* Throttle Bar */}
          <div className="text-[10px] text-slate-400 flex items-center justify-between mt-1">
            <span>THR:</span>
            <span className={player.throttle >= 0 ? 'text-amber-300' : 'text-rose-400'}>
              {player.throttle >= 0
                ? `${Math.round(player.throttle * 100)}%`
                : `REV ${Math.round(Math.abs(player.throttle) * 100)}%`}
            </span>
          </div>
        </div>

        {/* Altitude */}
        <div className="bg-slate-950/60 rounded-lg p-2 border border-slate-800/80">
          <div className="flex items-center justify-between text-slate-400 text-[10px] mb-0.5">
            <span className="flex items-center gap-1">
              <CompassIcon className="w-3 h-3 text-sky-400" /> ALTITUDE
            </span>
            <span className="text-slate-200 font-bold">{Math.round(player.altitude)} m</span>
          </div>
          <div className="text-[10px] text-slate-400 flex items-center justify-between mt-1">
            <span>CEILING:</span>
            <span className="text-slate-400">140m</span>
          </div>
        </div>
      </div>

      {/* Engine Damage Warning */}
      {player.engineIntegrity < 50 && (
        <div className="mt-2.5 flex items-center gap-1.5 px-2 py-1 rounded bg-rose-950/70 border border-rose-600/60 text-rose-300 text-[10px] font-mono animate-pulse">
          <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
          <span>ENGINE DAMAGED ({Math.round(player.engineIntegrity)}%): MAX SPEED REDUCED</span>
        </div>
      )}

      {/* Tether Warning */}
      {player.isTethered && (
        <div className="mt-2 flex items-center gap-1.5 px-2 py-1 rounded bg-sky-950/80 border border-sky-400/80 text-sky-200 text-[10px] font-mono animate-pulse">
          <span className="w-2 h-2 rounded-full bg-sky-400 animate-ping" />
          <span>HARPOON TETHERED: {player.tetherRemaining.toFixed(1)}s (-35% SPD)</span>
        </div>
      )}
    </div>
  );
};
