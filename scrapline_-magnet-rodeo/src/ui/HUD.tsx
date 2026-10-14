import React from 'react';
import { HUDState } from '../types/game';
import { CARGO_TUNING } from '../config/tuning';
import { Zap, Magnet, Pause, Volume2, VolumeX, ShieldAlert, ArrowRight } from 'lucide-react';

interface HUDProps {
  hud: HUDState;
  onPause: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
}

export const HUD: React.FC<HUDProps> = ({ hud, onPause, isMuted, onToggleMute }) => {
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const isContested = Boolean(hud.contestedCargoId);

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4 md:p-6 font-['Chakra_Petch',sans-serif]">
      {/* Top Bar: Match Scoreboard, Clock & Quick Actions */}
      <header className="flex items-start justify-between w-full">
        {/* Left: Player Bay Score */}
        <div className="flex items-center gap-3">
          <div className="bg-neutral-900/90 border-l-4 border-cyan-400 px-4 py-2 rounded-r-md backdrop-blur-md shadow-lg shadow-cyan-950/20">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-400">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              <span>Player Bay</span>
              <span className="text-neutral-500 font-mono">WEST</span>
            </div>
            <div className="text-3xl font-black text-cyan-300 font-mono tracking-tight flex items-baseline gap-1">
              <span>{hud.playerScore}</span>
              <span className="text-xs text-neutral-500 font-normal">/ {hud.scoreTarget}</span>
            </div>
          </div>
        </div>

        {/* Center: Match Clock or Sudden Death Banner */}
        <div className="flex flex-col items-center">
          <div className="bg-neutral-900/95 border border-neutral-800 px-6 py-2 rounded-md shadow-2xl backdrop-blur-md flex flex-col items-center">
            {hud.isSuddenDeath ? (
              <div className="flex flex-col items-center">
                <span className="text-xs font-bold text-amber-400 tracking-widest uppercase animate-pulse flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  Sudden Death Overtime
                </span>
                <span className="text-2xl font-black text-red-500 font-mono tracking-wider">
                  NEXT SCORE WINS
                </span>
              </div>
            ) : (
              <>
                <span className="text-[10px] font-bold tracking-widest text-neutral-400 uppercase">
                  Match Clock
                </span>
                <span
                  className={`text-2xl md:text-3xl font-black font-mono tracking-wider ${
                    hud.timeRemaining <= 15 ? 'text-red-400 animate-pulse' : 'text-neutral-100'
                  }`}
                >
                  {formatTime(hud.timeRemaining)}
                </span>
              </>
            )}
          </div>

          {/* Countdown Overlay for match start */}
          {hud.matchPhase === 'countdown' && (
            <div className="mt-8 flex flex-col items-center animate-bounce">
              <span className="text-7xl font-black text-amber-400 font-mono drop-shadow-[0_0_25px_rgba(245,158,11,0.8)]">
                {hud.countdownValue > 0 ? hud.countdownValue : 'GO!'}
              </span>
              <span className="text-sm font-bold tracking-widest text-neutral-300 uppercase mt-1">
                LATCH & HAUL CARGO!
              </span>
            </div>
          )}
        </div>

        {/* Right: Rival AI Bay Score & Top Controls */}
        <div className="flex items-center gap-3">
          <div className="bg-neutral-900/90 border-r-4 border-orange-500 px-4 py-2 rounded-l-md backdrop-blur-md shadow-lg shadow-orange-950/20 text-right">
            <div className="flex items-center justify-end gap-2 text-xs font-semibold uppercase tracking-wider text-orange-400">
              <span className="text-neutral-500 font-mono">EAST</span>
              <span>Rival Tug</span>
              <span className="w-2 h-2 rounded-full bg-orange-500" />
            </div>
            <div className="text-3xl font-black text-orange-400 font-mono tracking-tight flex items-baseline justify-end gap-1">
              <span>{hud.aiScore}</span>
              <span className="text-xs text-neutral-500 font-normal">/ {hud.scoreTarget}</span>
            </div>
          </div>

          {/* Top action buttons */}
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              onClick={onToggleMute}
              className="p-2.5 rounded-md bg-neutral-900/80 border border-neutral-700 hover:border-neutral-500 hover:bg-neutral-800 text-neutral-300 transition-colors"
              title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              onClick={onPause}
              className="p-2.5 rounded-md bg-neutral-900/80 border border-neutral-700 hover:border-neutral-500 hover:bg-neutral-800 text-neutral-300 transition-colors"
              title="Pause Match (ESC)"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Middle Alerts & Live Ticker */}
      <div className="flex flex-col items-center justify-center gap-2 max-w-md mx-auto">
        {/* Contested / Tug of war banner */}
        {isContested && (
          <div className="bg-red-950/90 border-2 border-red-500 text-red-200 px-4 py-1.5 rounded shadow-lg backdrop-blur-md flex items-center gap-2 text-sm font-bold uppercase tracking-wider animate-pulse">
            <ShieldAlert className="w-4 h-4 text-red-400" />
            <span>TUG-OF-WAR ACTIVE! BOOST TO BREAK AI GRIP!</span>
          </div>
        )}

        {/* Stagger Warning */}
        {hud.playerIsStaggered && (
          <div className="bg-amber-950/90 border border-amber-500 text-amber-200 px-4 py-1 rounded text-xs font-bold uppercase tracking-wider animate-bounce">
            STAGGERED! CONTROLS IMPAIRED!
          </div>
        )}

        {/* Recent match events */}
        <div className="flex flex-col items-center gap-1">
          {hud.recentMessages.slice(0, 2).map((msg) => {
            let badgeBg = 'bg-neutral-900/90 border-neutral-700 text-neutral-200';
            if (msg.type === 'score') badgeBg = 'bg-cyan-950/90 border-cyan-500 text-cyan-200';
            if (msg.type === 'steal') badgeBg = 'bg-emerald-950/90 border-emerald-500 text-emerald-200';
            if (msg.type === 'warning') badgeBg = 'bg-red-950/90 border-red-500 text-red-200';
            if (msg.type === 'stagger') badgeBg = 'bg-amber-950/90 border-amber-500 text-amber-200';

            return (
              <div
                key={msg.id}
                className={`px-3 py-1 rounded text-xs font-semibold tracking-wide border shadow backdrop-blur-sm transition-all ${badgeBg}`}
              >
                {msg.text}
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Controls & Equipment HUD */}
      <footer className="flex items-end justify-between w-full">
        {/* Left: Tether Status & Target Indicator */}
        <div className="bg-neutral-900/90 border border-neutral-800 p-3.5 rounded-lg shadow-xl backdrop-blur-md flex flex-col gap-2 min-w-[240px]">
          <div className="flex items-center justify-between text-xs text-neutral-400 border-b border-neutral-800 pb-1.5">
            <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-neutral-300">
              <Magnet className={`w-3.5 h-3.5 ${hud.playerTetherActive ? 'text-cyan-400' : 'text-neutral-500'}`} />
              Magnet Tether
            </span>
            <span className="font-mono text-[11px] text-neutral-400">
              [SPACE]
            </span>
          </div>

          {hud.playerTetherActive ? (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-cyan-300">HAULING CARGO</span>
                <span
                  className={`font-mono text-[11px] font-bold ${
                    hud.playerTetherStrain > 0.75 ? 'text-red-400 animate-pulse' : 'text-neutral-400'
                  }`}
                >
                  Strain: {Math.round(hud.playerTetherStrain * 100)}%
                </span>
              </div>
              {/* Strain progress bar */}
              <div className="w-full bg-neutral-800 h-1.5 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-75 ${
                    hud.playerTetherStrain > 0.75
                      ? 'bg-red-500'
                      : hud.playerTetherStrain > 0.45
                      ? 'bg-amber-400'
                      : 'bg-cyan-400'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(8, hud.playerTetherStrain * 100))}%` }}
                />
              </div>
              <div className="text-[10px] text-neutral-400 flex items-center gap-1">
                <span>Drag into</span>
                <span className="text-cyan-400 font-bold uppercase">Blue Bay (West)</span>
                <ArrowRight className="w-3 h-3 text-cyan-400" />
              </div>
            </div>
          ) : hud.playerTargetedCargo ? (
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                <span className="font-bold text-neutral-200">
                  Target: {CARGO_TUNING[hud.playerTargetedCargo].name}
                </span>
              </div>
              <span className="text-[11px] font-mono text-cyan-400 font-bold">
                +{CARGO_TUNING[hud.playerTargetedCargo].value} PTS
              </span>
            </div>
          ) : (
            <div className="text-xs text-neutral-500 italic">
              Aim forward at cargo pods to latch
            </div>
          )}
        </div>

        {/* Center: Key Legend */}
        <div className="hidden md:flex items-center gap-4 bg-neutral-900/80 border border-neutral-800/80 px-4 py-2 rounded-md backdrop-blur-sm text-xs text-neutral-400">
          <div className="flex items-center gap-1.5">
            <kbd className="px-1.5 py-0.5 rounded bg-neutral-800 border border-neutral-700 font-mono text-[10px] text-neutral-300">
              W A S D
            </kbd>
            <span>Drive / Steer</span>
          </div>
          <span className="text-neutral-700">·</span>
          <div className="flex items-center gap-1.5">
            <kbd className="px-1.5 py-0.5 rounded bg-neutral-800 border border-neutral-700 font-mono text-[10px] text-neutral-300">
              SPACE
            </kbd>
            <span>Latch / Release</span>
          </div>
          <span className="text-neutral-700">·</span>
          <div className="flex items-center gap-1.5">
            <kbd className="px-1.5 py-0.5 rounded bg-neutral-800 border border-neutral-700 font-mono text-[10px] text-neutral-300">
              SHIFT
            </kbd>
            <span>Boost</span>
          </div>
        </div>

        {/* Right: Boost Drive Gauge */}
        <div className="bg-neutral-900/90 border border-neutral-800 p-3.5 rounded-lg shadow-xl backdrop-blur-md flex flex-col gap-2 min-w-[200px]">
          <div className="flex items-center justify-between text-xs text-neutral-400 border-b border-neutral-800 pb-1.5">
            <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-neutral-300">
              <Zap className={`w-3.5 h-3.5 ${hud.playerBoostReady ? 'text-amber-400' : 'text-neutral-500'}`} />
              Boost Jet
            </span>
            <span className="font-mono text-[11px] text-neutral-400">
              [SHIFT]
            </span>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <span
                className={`font-bold uppercase tracking-wider ${
                  hud.playerIsBoosting
                    ? 'text-cyan-400 animate-pulse'
                    : hud.playerBoostReady
                    ? 'text-amber-400 font-black'
                    : 'text-neutral-500'
                }`}
              >
                {hud.playerIsBoosting ? 'FIRING BOOST!' : hud.playerBoostReady ? 'BOOST READY' : 'RECHARGING...'}
              </span>
            </div>

            {/* Boost meter bar */}
            <div className="w-full bg-neutral-800 h-2 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-75 ${
                  hud.playerBoostReady
                    ? 'bg-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.6)]'
                    : 'bg-neutral-600'
                }`}
                style={{ width: `${hud.playerBoostReady ? 100 : (1 - hud.playerBoostCooldownPct) * 100}%` }}
              />
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
