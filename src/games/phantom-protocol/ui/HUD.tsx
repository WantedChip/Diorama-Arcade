import React from 'react';
import { SimulationSnapshot } from '../simulation/GameSimulation';
import { Volume2, VolumeX, Pause, ShieldAlert, Disc3, Radio, Footprints, Zap } from 'lucide-react';
import { soundEngine } from '../audio/SoundEngine';
import { playerTuning } from '../config/tuning';

interface HUDProps {
  snapshot: SimulationSnapshot;
  onPause: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
}

export const HUD: React.FC<HUDProps> = ({
  snapshot,
  onPause,
  isMuted,
  onToggleMute,
}) => {
  const { player, globalAlarmMeter, activePrompt } = snapshot;

  // Detection color style
  let meterColor = 'bg-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.7)]';
  let meterTextColor = 'text-cyan-400';
  let meterStatusText = 'STEALTH MAINTAINED';
  if (globalAlarmMeter >= 100) {
    meterColor = 'bg-rose-500 shadow-[0_0_16px_rgba(244,63,94,0.9)] animate-pulse';
    meterTextColor = 'text-rose-400 font-bold';
    meterStatusText = 'SECURITY ALARM / PURSUIT';
  } else if (globalAlarmMeter >= 35) {
    meterColor = 'bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.8)]';
    meterTextColor = 'text-amber-400 font-semibold';
    meterStatusText = 'INVESTIGATION DETECTED';
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-4 md:p-6 select-none font-sans">
      {/* Top Bar: Mission Header & Global Detection Meter */}
      <header className="flex items-start justify-between gap-4 pointer-events-auto">
        {/* Left: Operative Status & Objective */}
        <div className="flex flex-col gap-1.5 bg-neutral-950/85 backdrop-blur-xl border border-neutral-800/80 px-4 py-3 rounded-xl shadow-2xl max-w-sm">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-neutral-400 uppercase font-display">
            <Radio className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
            <span>Sector {snapshot.currentLevelIndex + 1} // {snapshot.levelConfig.name}</span>
          </div>

          <div className="flex items-center gap-2.5 mt-0.5">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                player.hasObjective
                  ? 'bg-amber-400 shadow-[0_0_10px_#f59e0b] animate-ping'
                  : 'bg-neutral-600'
              }`}
            />
            <span className="text-sm font-semibold text-neutral-100 tracking-tight">
              {player.hasObjective
                ? `${snapshot.levelConfig.objectiveName} Secured · Proceed to Helipad`
                : `Primary Objective: Steal ${snapshot.levelConfig.objectiveName}`}
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs text-neutral-400 mt-1 border-t border-neutral-800/80 pt-1.5 font-mono-numbers">
            <span>Mission Time: {snapshot.stats.missionTime.toFixed(1)}s</span>
            <span>·</span>
            <span>Power Grids Cut: {snapshot.stats.breakersCut}</span>
          </div>
        </div>

        {/* Center: Global Alarm Meter */}
        <div className="flex flex-col items-center gap-1.5 bg-neutral-950/90 backdrop-blur-xl border border-neutral-800/80 px-6 py-3 rounded-xl shadow-2xl min-w-[300px]">
          <div className="flex items-center justify-between w-full text-xs font-semibold tracking-wider uppercase font-display">
            <span className="flex items-center gap-1.5 text-neutral-300">
              <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
              <span>Guard Awareness</span>
            </span>
            <span className={meterTextColor}>{meterStatusText}</span>
          </div>

          {/* Meter Bar */}
          <div className="w-full h-2.5 bg-neutral-900 rounded-full overflow-hidden p-0.5 border border-neutral-700/60 shadow-inner">
            <div
              className={`h-full transition-all duration-100 ease-out rounded-full ${meterColor}`}
              style={{ width: `${Math.min(100, Math.max(0, globalAlarmMeter))}%` }}
            />
          </div>
          <div className="w-full flex justify-between text-[10px] text-neutral-500 font-mono-numbers">
            <span>PATROL (0%)</span>
            <span>SUSPICIOUS (35%)</span>
            <span>CRITICAL ALERT (100%)</span>
          </div>
        </div>

        {/* Right: Audio & Pause Controls */}
        <div className="flex items-center gap-2">
          <button
            data-interactive="true"
            onClick={() => {
              soundEngine.playUIClick();
              onToggleMute();
            }}
            className="flex items-center justify-center w-10 h-10 bg-neutral-900/85 hover:bg-neutral-800 border border-neutral-700/80 text-neutral-300 hover:text-white rounded-xl transition-all shadow-lg cursor-pointer"
            title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
          </button>

          <button
            data-interactive="true"
            onClick={() => {
              soundEngine.playUIClick();
              onPause();
            }}
            className="flex items-center gap-2 px-3.5 h-10 bg-neutral-900/85 hover:bg-neutral-800 border border-neutral-700/80 text-neutral-300 hover:text-white rounded-xl text-xs font-semibold transition-all shadow-lg cursor-pointer"
            title="Pause Protocol (Esc)"
          >
            <Pause className="w-4 h-4" />
            <span className="hidden sm:inline">Pause</span>
          </button>
        </div>
      </header>

      {/* Center Screen: Interactive Context Prompt & Extraction Channel */}
      <div className="flex flex-col items-center justify-center gap-3">
        {/* Extraction Progress */}
        {player.extractionProgress > 0 && (
          <div className="flex flex-col items-center gap-2.5 bg-neutral-950/95 backdrop-blur-2xl border border-emerald-500/60 px-7 py-4 rounded-2xl shadow-[0_0_35px_rgba(16,185,129,0.3)] animate-pulse">
            <span className="text-xs font-bold tracking-widest text-emerald-400 uppercase font-display">
              Air Extraction Channeling
            </span>
            <div className="w-72 h-3.5 bg-neutral-900 rounded-full overflow-hidden border border-emerald-500/40 p-0.5">
              <div
                className="h-full bg-emerald-400 rounded-full transition-all duration-75 shadow-[0_0_10px_#10b981]"
                style={{ width: `${player.extractionProgress * 100}%` }}
              />
            </div>
            <span className="text-[11px] text-neutral-400">Keep operative positioned within helipad radius</span>
          </div>
        )}

        {/* Interaction Prompt */}
        {activePrompt && player.extractionProgress <= 0 && (
          <div className="flex items-center gap-3 bg-neutral-950/90 backdrop-blur-xl border border-cyan-500/70 px-6 py-3 rounded-xl shadow-[0_0_25px_rgba(6,182,212,0.3)] animate-in fade-in zoom-in-95 duration-150">
            <span className="px-2 py-0.5 bg-cyan-400 text-neutral-950 text-xs font-black rounded shadow-[0_0_8px_rgba(34,211,238,0.8)]">
              E
            </span>
            <span className="text-xs font-bold text-neutral-100 tracking-wide font-display">
              {activePrompt.prompt}
            </span>
          </div>
        )}
      </div>

      {/* Bottom Bar: Diagnostics & Tactical Tools */}
      <footer className="flex items-end justify-between gap-4 pointer-events-auto">
        {/* Left: Stealth Acoustic Footstep Sensor */}
        <div className="flex items-center gap-3 bg-neutral-950/85 backdrop-blur-xl border border-neutral-800/80 px-4 py-3 rounded-xl shadow-2xl">
          <Footprints
            className={`w-5 h-5 ${
              player.isRunning && player.surface === 'marble'
                ? 'text-rose-400 animate-bounce drop-shadow-[0_0_8px_#f43f5e]'
                : player.isMoving
                ? 'text-cyan-400'
                : 'text-neutral-500'
            }`}
          />
          <div className="flex flex-col text-xs">
            <div className="flex items-center gap-2 font-semibold">
              <span className="text-neutral-200">
                {player.state === 'inVent'
                  ? 'Concealed in Air Ducts'
                  : player.isRunning
                  ? 'Tactical Sprint'
                  : player.isMoving
                  ? 'Silent Cadence'
                  : 'Stationary'}
              </span>
              <span className="text-neutral-600">·</span>
              <span className="text-neutral-400 capitalize">Floor: {player.surface}</span>
            </div>
            <span
              className={`text-[11px] ${
                player.isRunning && player.surface === 'marble'
                  ? 'text-rose-400 font-bold'
                  : 'text-neutral-500'
              }`}
            >
              {player.isRunning && player.surface === 'marble'
                ? 'Acoustic Alert: Sprinting on polished marble emits loud ripples!'
                : player.surface === 'carpet'
                ? 'Acoustic Dampened: Carpet completely suppresses noise'
                : 'Hold Shift to sprint'}
            </span>
          </div>
        </div>

        {/* Center: Key Guide */}
        <div className="hidden lg:flex items-center gap-4 text-xs text-neutral-400 bg-neutral-950/75 backdrop-blur-xl border border-neutral-800/70 px-4 py-2 rounded-xl">
          <div className="flex items-center gap-1.5">
            <kbd className="px-1.5 py-0.5 bg-neutral-800 border border-neutral-700 rounded text-[11px] font-mono text-neutral-200">WASD</kbd>
            <span>Move</span>
          </div>
          <div className="flex items-center gap-1.5">
            <kbd className="px-1.5 py-0.5 bg-neutral-800 border border-neutral-700 rounded text-[11px] font-mono text-neutral-200">Shift</kbd>
            <span>Run</span>
          </div>
          <div className="flex items-center gap-1.5">
            <kbd className="px-1.5 py-0.5 bg-neutral-800 border border-neutral-700 rounded text-[11px] font-mono text-neutral-200">E</kbd>
            <span>Interact</span>
          </div>
          <div className="flex items-center gap-1.5">
            <kbd className="px-1.5 py-0.5 bg-neutral-800 border border-neutral-700 rounded text-[11px] font-mono text-neutral-200">Q / Click</kbd>
            <span>Distract</span>
          </div>
        </div>

        {/* Right: Gold Distraction Coins */}
        <div className="flex items-center gap-3 bg-neutral-950/85 backdrop-blur-xl border border-neutral-800/80 px-4 py-3 rounded-xl shadow-2xl">
          <div className="flex flex-col items-end text-xs">
            <span className="font-bold text-neutral-200 font-display">Decoy Coins</span>
            <span className="text-[11px] text-neutral-400">Aim with cursor + Q / Left-Click</span>
          </div>
          <div className="flex items-center gap-1.5">
            {Array.from({ length: playerTuning.startingCoins }).map((_, idx) => (
              <div
                key={idx}
                className={`w-7 h-7 rounded-full flex items-center justify-center border transition-all ${
                  idx < player.coinsRemaining
                    ? 'bg-amber-500/25 border-amber-400 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.6)]'
                    : 'bg-neutral-900 border-neutral-800 text-neutral-600'
                }`}
                title="Distraction Coin"
              >
                <Disc3 className="w-4 h-4" />
              </div>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
};
