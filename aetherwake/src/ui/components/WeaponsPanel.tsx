import React from 'react';
import { HUDSnapshot } from '../../types/game';
import { Crosshair, Anchor, Flame } from 'lucide-react';
import { inputManager } from '../../game/input/InputManager';

interface WeaponsPanelProps {
  player: HUDSnapshot['player'];
}

export const WeaponsPanel: React.FC<WeaponsPanelProps> = ({ player }) => {
  const handleFire = (action: 'firePort' | 'fireStarboard' | 'fireHarpoon') => {
    inputManager.trigger(action);
  };

  return (
    <div className="bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-xl p-3 shadow-2xl text-slate-200 select-none w-80 pointer-events-auto">
      <div className="text-[10px] font-mono uppercase tracking-widest text-slate-400 mb-2 flex items-center justify-between">
        <span className="flex items-center gap-1 font-bold text-amber-300">
          <Crosshair className="w-3.5 h-3.5 text-amber-400" /> WEAPONS BATTERY
        </span>
        <span className="text-[10px] text-slate-400">TAP KEY OR CLICK FIRE</span>
      </div>

      <div className="space-y-2.5 font-mono">
        {/* 1. Port Broadside (Key J) */}
        <div
          onClick={() => player.portReady && handleFire('firePort')}
          className={`p-2.5 rounded-lg border transition-all duration-150 relative overflow-hidden ${
            player.portReady
              ? player.enemyInPortArc
                ? 'bg-amber-950/60 border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.35)] cursor-pointer hover:bg-amber-900/60'
                : 'bg-slate-950/80 border-slate-700 hover:border-amber-500/60 cursor-pointer hover:bg-slate-900'
              : 'bg-slate-950/40 border-slate-800 opacity-80 cursor-not-allowed'
          }`}
        >
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="flex items-center gap-1.5 font-bold">
              <span className="px-1.5 py-0.5 bg-slate-800 text-amber-300 rounded border border-slate-600 text-[10px] font-mono font-black">
                J
              </span>
              <span className="text-slate-100">PORT CANNONS</span>
            </span>

            <div className="flex items-center gap-2">
              <span
                className={`text-[10px] font-bold ${
                  player.portReady
                    ? player.enemyInPortArc
                      ? 'text-amber-300 font-extrabold animate-pulse'
                      : 'text-emerald-400'
                    : 'text-amber-500'
                }`}
              >
                {player.portReady
                  ? player.enemyInPortArc
                    ? 'TARGET IN ARC!'
                    : 'READY'
                  : `RELOAD ${Math.round(player.portReload * 100)}%`}
              </span>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleFire('firePort');
                }}
                disabled={!player.portReady}
                className={`px-2 py-0.5 rounded text-[10px] font-black uppercase transition-all flex items-center gap-1 ${
                  player.portReady
                    ? player.enemyInPortArc
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md shadow-amber-500/30 active:scale-95'
                      : 'bg-amber-600/80 hover:bg-amber-500 text-slate-950 active:scale-95'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Flame className="w-2.5 h-2.5" />
                FIRE
              </button>
            </div>
          </div>

          {/* Reload Bar */}
          <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-100 ${
                player.portReady ? 'bg-amber-400' : 'bg-slate-600'
              }`}
              style={{ width: `${Math.round(player.portReload * 100)}%` }}
            />
          </div>
        </div>

        {/* 2. Starboard Broadside (Key K) */}
        <div
          onClick={() => player.starboardReady && handleFire('fireStarboard')}
          className={`p-2.5 rounded-lg border transition-all duration-150 relative overflow-hidden ${
            player.starboardReady
              ? player.enemyInStarboardArc
                ? 'bg-amber-950/60 border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.35)] cursor-pointer hover:bg-amber-900/60'
                : 'bg-slate-950/80 border-slate-700 hover:border-amber-500/60 cursor-pointer hover:bg-slate-900'
              : 'bg-slate-950/40 border-slate-800 opacity-80 cursor-not-allowed'
          }`}
        >
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="flex items-center gap-1.5 font-bold">
              <span className="px-1.5 py-0.5 bg-slate-800 text-amber-300 rounded border border-slate-600 text-[10px] font-mono font-black">
                K
              </span>
              <span className="text-slate-100">STBD CANNONS</span>
            </span>

            <div className="flex items-center gap-2">
              <span
                className={`text-[10px] font-bold ${
                  player.starboardReady
                    ? player.enemyInStarboardArc
                      ? 'text-amber-300 font-extrabold animate-pulse'
                      : 'text-emerald-400'
                    : 'text-amber-500'
                }`}
              >
                {player.starboardReady
                  ? player.enemyInStarboardArc
                    ? 'TARGET IN ARC!'
                    : 'READY'
                  : `RELOAD ${Math.round(player.starboardReload * 100)}%`}
              </span>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleFire('fireStarboard');
                }}
                disabled={!player.starboardReady}
                className={`px-2 py-0.5 rounded text-[10px] font-black uppercase transition-all flex items-center gap-1 ${
                  player.starboardReady
                    ? player.enemyInStarboardArc
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md shadow-amber-500/30 active:scale-95'
                      : 'bg-amber-600/80 hover:bg-amber-500 text-slate-950 active:scale-95'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Flame className="w-2.5 h-2.5" />
                FIRE
              </button>
            </div>
          </div>

          {/* Reload Bar */}
          <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-100 ${
                player.starboardReady ? 'bg-amber-400' : 'bg-slate-600'
              }`}
              style={{ width: `${Math.round(player.starboardReload * 100)}%` }}
            />
          </div>
        </div>

        {/* 3. Bow Harpoon (Key L or Space) */}
        <div
          onClick={() => player.harpoonReady && handleFire('fireHarpoon')}
          className={`p-2.5 rounded-lg border transition-all duration-150 relative overflow-hidden ${
            player.harpoonReady
              ? player.enemyInHarpoonArc
                ? 'bg-sky-950/60 border-sky-400 shadow-[0_0_15px_rgba(56,189,248,0.35)] cursor-pointer hover:bg-sky-900/60'
                : 'bg-slate-950/80 border-slate-700 hover:border-sky-500/60 cursor-pointer hover:bg-slate-900'
              : 'bg-slate-950/40 border-slate-800 opacity-80 cursor-not-allowed'
          }`}
        >
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="flex items-center gap-1.5 font-bold">
              <span className="px-1.5 py-0.5 bg-slate-800 text-sky-300 rounded border border-slate-600 text-[10px] font-mono font-black">
                L / SPC
              </span>
              <span className="flex items-center gap-1 text-slate-100">
                <Anchor className="w-3.5 h-3.5 text-sky-400" /> BOW HARPOON
              </span>
            </span>

            <div className="flex items-center gap-2">
              <span
                className={`text-[10px] font-bold ${
                  player.harpoonReady
                    ? player.enemyInHarpoonArc
                      ? 'text-sky-300 font-extrabold animate-pulse'
                      : 'text-sky-400'
                    : 'text-slate-400'
                }`}
              >
                {player.harpoonReady
                  ? player.enemyInHarpoonArc
                    ? 'LOCK ACQUIRED'
                    : 'READY'
                  : `RELOAD ${Math.round(player.harpoonReload * 100)}%`}
              </span>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleFire('fireHarpoon');
                }}
                disabled={!player.harpoonReady}
                className={`px-2 py-0.5 rounded text-[10px] font-black uppercase transition-all flex items-center gap-1 ${
                  player.harpoonReady
                    ? player.enemyInHarpoonArc
                      ? 'bg-sky-400 hover:bg-sky-300 text-slate-950 shadow-md shadow-sky-400/30 active:scale-95 animate-pulse'
                      : 'bg-sky-500/80 hover:bg-sky-400 text-slate-950 active:scale-95'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Anchor className="w-2.5 h-2.5" />
                FIRE
              </button>
            </div>
          </div>

          {/* Reload Bar */}
          <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-100 ${
                player.harpoonReady ? 'bg-sky-400' : 'bg-slate-600'
              }`}
              style={{ width: `${Math.round(player.harpoonReload * 100)}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
