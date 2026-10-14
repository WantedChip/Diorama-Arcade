import React from 'react';
import { Pause, Shield, Zap, Flame, AlertTriangle } from 'lucide-react';
import { MatchSnapshot } from '../types/game';

interface HUDProps {
  snapshot: MatchSnapshot;
  onPause: () => void;
}

export const HUD: React.FC<HUDProps> = ({ snapshot, onPause }) => {
  const { playerState, aliveCount, totalMechs, collapseTimer, collapseWarning, recentEventText, phase, countdown } = snapshot;

  const charge = playerState?.abilities.charge;
  const shield = playerState?.abilities.shield;
  const stomp = playerState?.abilities.stomp;

  return (
    <div className="absolute inset-0 pointer-events-none select-none overflow-hidden font-sans">
      {/* Danger perimeter warning when on cracked tile - clear center, zero screen darkening */}
      {playerState?.onDangerTile && (
        <div className="absolute inset-0 pointer-events-none animate-pulse shadow-[inset_0_0_50px_rgba(239,68,68,0.4)] border-4 border-red-500/30" />
      )}

      {/* Top Status Header */}
      <div className="absolute top-4 inset-x-4 md:inset-x-8 flex items-center justify-between pointer-events-auto">
        {/* Left: Combatants remaining */}
        <div className="flex items-center gap-3 bg-slate-900/85 backdrop-blur-md border border-slate-700/60 px-4 py-2 rounded-xl shadow-lg">
          <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
          <div className="flex flex-col">
            <span className="text-[10px] tracking-wider uppercase text-slate-400 font-semibold font-display">Combatants</span>
            <span className="text-sm font-bold text-slate-100 tabular-nums">
              {aliveCount} <span className="text-slate-500 font-normal">/ {totalMechs} MECHS</span>
            </span>
          </div>
        </div>

        {/* Center: Arena collapse warning */}
        <div className={`flex items-center gap-2.5 px-4 py-2 rounded-xl backdrop-blur-md border transition-all duration-300 shadow-lg ${
          collapseWarning
            ? 'bg-amber-500/25 border-amber-400 text-amber-200 animate-bounce'
            : 'bg-slate-900/85 border-slate-700/60 text-slate-300'
        }`}>
          <AlertTriangle className={`w-4 h-4 ${collapseWarning ? 'text-amber-400 animate-spin' : 'text-slate-400'}`} />
          <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wide">
            <span>{collapseWarning ? 'RING DESTABILIZING' : 'RING COLLAPSE IN'}</span>
            <span className="font-mono tabular-nums font-bold text-sm text-cyan-300">
              {collapseTimer.toFixed(1)}s
            </span>
          </div>
        </div>

        {/* Right: Pause control */}
        <div className="flex items-center gap-2">
          <button
            onClick={onPause}
            className="flex items-center gap-1.5 bg-slate-900/85 hover:bg-slate-800 backdrop-blur-md border border-slate-700/60 px-3.5 py-2 rounded-xl text-slate-300 hover:text-white transition-all shadow-lg active:scale-95 cursor-pointer"
            title="Pause (Esc)"
          >
            <Pause className="w-4 h-4" />
            <span className="text-xs font-medium hidden sm:inline">PAUSE (ESC)</span>
          </button>
        </div>
      </div>

      {/* Center Event Callout */}
      {recentEventText && (
        <div className="absolute top-24 inset-x-0 flex justify-center pointer-events-none">
          <div className="bg-slate-950/90 border border-cyan-400/40 px-6 py-2 rounded-full shadow-2xl backdrop-blur-md animate-in fade-in zoom-in-95 duration-150">
            <span className="text-sm md:text-base font-extrabold tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-amber-200 to-rose-400 font-display">
              {recentEventText}
            </span>
          </div>
        </div>
      )}

      {/* Countdown overlay */}
      {phase === 'countdown' && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-[2px]">
          <div className="text-center animate-pulse">
            <div className="text-7xl md:text-9xl font-black text-transparent bg-clip-text bg-gradient-to-b from-cyan-300 to-blue-600 font-display drop-shadow-[0_0_35px_rgba(6,182,212,0.6)]">
              {countdown > 0 ? countdown : 'SUMO!'}
            </div>
            <p className="mt-2 text-sm tracking-widest uppercase text-cyan-200/80 font-medium">
              KNOCK RIVALS INTO THE ABYSS
            </p>
          </div>
        </div>
      )}

      {/* Bottom Ability Dock */}
      <div className="absolute bottom-6 inset-x-0 flex flex-col items-center gap-2 pointer-events-auto">
        <div className="flex items-center gap-3 bg-slate-950/80 backdrop-blur-xl border border-slate-800/80 p-2.5 rounded-2xl shadow-2xl">
          {/* Ability 1: Directional Charge */}
          <div className={`relative flex flex-col items-center justify-center w-20 sm:w-24 h-20 rounded-xl border p-2 transition-all ${
            charge?.ready
              ? 'bg-slate-900/90 border-cyan-500/50 shadow-[0_0_15px_rgba(6,182,212,0.2)]'
              : 'bg-slate-950/70 border-slate-800 opacity-60'
          }`}>
            <div className="flex items-center gap-1 text-cyan-400 mb-1">
              <Zap className="w-4 h-4" />
              <span className="text-[10px] font-bold tracking-wider font-display">CHARGE</span>
            </div>
            <div className="relative w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
              <div
                className={`h-full transition-all duration-75 ${charge?.ready ? 'bg-cyan-400 shadow-[0_0_8px_#38bdf8]' : 'bg-slate-600'}`}
                style={{
                  width: `${charge ? (charge.ready ? 100 : Math.max(0, 100 - (charge.remaining / charge.max) * 100)) : 0}%`,
                }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between w-full px-1">
              <span className="text-[10px] font-mono font-bold text-slate-400">
                {charge?.ready ? 'READY' : `${charge?.remaining.toFixed(1)}s`}
              </span>
              <kbd className="px-1.5 py-0.5 text-[9px] font-mono bg-slate-800 text-cyan-300 border border-slate-700 rounded font-bold">
                SPACE
              </kbd>
            </div>
          </div>

          {/* Ability 2: Kinetic Shield */}
          <div className={`relative flex flex-col items-center justify-center w-20 sm:w-24 h-20 rounded-xl border p-2 transition-all ${
            shield?.ready
              ? 'bg-slate-900/90 border-amber-500/50 shadow-[0_0_15px_rgba(245,158,11,0.2)]'
              : 'bg-slate-950/70 border-slate-800 opacity-60'
          }`}>
            <div className="flex items-center gap-1 text-amber-400 mb-1">
              <Shield className="w-4 h-4" />
              <span className="text-[10px] font-bold tracking-wider font-display">SHIELD</span>
            </div>
            <div className="relative w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
              <div
                className={`h-full transition-all duration-75 ${shield?.ready ? 'bg-amber-400 shadow-[0_0_8px_#f59e0b]' : 'bg-slate-600'}`}
                style={{
                  width: `${shield ? (shield.ready ? 100 : Math.max(0, 100 - (shield.remaining / shield.max) * 100)) : 0}%`,
                }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between w-full px-1">
              <span className="text-[10px] font-mono font-bold text-slate-400">
                {shield?.ready ? 'PARRY' : `${shield?.remaining.toFixed(1)}s`}
              </span>
              <kbd className="px-1.5 py-0.5 text-[9px] font-mono bg-slate-800 text-amber-300 border border-slate-700 rounded font-bold">
                SHIFT
              </kbd>
            </div>
          </div>

          {/* Ability 3: EMP Stomp */}
          <div className={`relative flex flex-col items-center justify-center w-20 sm:w-24 h-20 rounded-xl border p-2 transition-all ${
            stomp?.ready
              ? 'bg-slate-900/90 border-rose-500/50 shadow-[0_0_15px_rgba(244,63,94,0.2)]'
              : 'bg-slate-950/70 border-slate-800 opacity-60'
          }`}>
            <div className="flex items-center gap-1 text-rose-400 mb-1">
              <Flame className="w-4 h-4" />
              <span className="text-[10px] font-bold tracking-wider font-display">STOMP</span>
            </div>
            <div className="relative w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
              <div
                className={`h-full transition-all duration-75 ${stomp?.ready ? 'bg-rose-500 shadow-[0_0_8px_#f43f5e]' : 'bg-slate-600'}`}
                style={{
                  width: `${stomp ? (stomp.ready ? 100 : Math.max(0, 100 - (stomp.remaining / stomp.max) * 100)) : 0}%`,
                }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between w-full px-1">
              <span className="text-[10px] font-mono font-bold text-slate-400">
                {stomp?.ready ? 'CRACK' : `${stomp?.remaining.toFixed(1)}s`}
              </span>
              <kbd className="px-1.5 py-0.5 text-[9px] font-mono bg-slate-800 text-rose-300 border border-slate-700 rounded font-bold">
                Q
              </kbd>
            </div>
          </div>
        </div>

        {/* Quick controls hint */}
        <div className="text-[11px] text-slate-400 bg-slate-950/60 backdrop-blur-sm border border-slate-800/40 px-3 py-1 rounded-full">
          <span>WASD: Move</span>
          <span className="mx-2 text-slate-600">·</span>
          <span>Space: Charge</span>
          <span className="mx-2 text-slate-600">·</span>
          <span>Shift / E: Shield Parry</span>
          <span className="mx-2 text-slate-600">·</span>
          <span>Q / F: EMP Stomp</span>
        </div>
      </div>
    </div>
  );
};
