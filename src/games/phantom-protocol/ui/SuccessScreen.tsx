import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { GameStats, LevelConfig } from '../types/game';
import { Award, RotateCcw, Home, Clock, Eye, Disc3, Zap, ShieldCheck, ArrowRight, CheckCircle2, LogOut } from 'lucide-react';
import { soundEngine } from '../audio/SoundEngine';

interface SuccessScreenProps {
  stats: GameStats;
  currentLevelIndex: number;
  totalLevels: number;
  levelConfig: LevelConfig;
  onRestart: () => void;
  onNextLevel: () => void;
  onMenu: () => void;
  onExit?: () => void;
}

export const SuccessScreen: React.FC<SuccessScreenProps> = ({
  stats,
  currentLevelIndex,
  totalLevels,
  levelConfig,
  onRestart,
  onNextLevel,
  onMenu,
  onExit,
}) => {
  const hasNextLevel = currentLevelIndex < totalLevels - 1;

  useEffect(() => {
    try {
      confetti({
        particleCount: 85,
        spread: 75,
        origin: { y: 0.6 },
        colors: ['#00f0ff', '#10b981', '#f59e0b', '#38bdf8'],
      });
    } catch {
      // ignore
    }
  }, []);

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-neutral-950/90 backdrop-blur-xl p-4 sm:p-6 font-sans">
      <div className="w-full max-w-lg bg-neutral-950/95 border border-emerald-500/50 rounded-3xl shadow-[0_0_50px_rgba(16,185,129,0.25)] p-6 sm:p-8 flex flex-col gap-6 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-800 pb-5">
          <div className="flex items-center gap-3.5">
            <div className="w-13 h-13 rounded-2xl bg-emerald-950/70 border border-emerald-500/60 flex items-center justify-center text-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.35)]">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-400 font-display flex items-center gap-2">
                <span>Sector {currentLevelIndex + 1} Cleared</span>
                <span>·</span>
                <span>{levelConfig.codename}</span>
              </div>
              <h2 className="text-2xl font-extrabold text-white font-display tracking-tight mt-0.5">
                {hasNextLevel ? 'Extraction Complete' : 'Campaign Mastered'}
              </h2>
            </div>
          </div>

          {/* Stealth Rating Badge */}
          <div className="flex flex-col items-center justify-center w-14 h-14 rounded-2xl bg-neutral-900 border border-emerald-500/70 shadow-lg">
            <span className="text-[10px] uppercase font-bold text-neutral-400 font-display">Rank</span>
            <span className="text-2xl font-black text-emerald-400 font-display">
              {stats.stealthRating}
            </span>
          </div>
        </div>

        {/* Level Banner */}
        <div className="bg-neutral-900/60 border border-neutral-800 rounded-2xl p-4 flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-xs text-neutral-400 font-medium">Completed Sector</span>
            <span className="text-sm font-bold text-neutral-100 font-display">{levelConfig.name}</span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 border border-emerald-500/40 rounded-full text-xs font-semibold text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Asset Secured</span>
          </div>
        </div>

        {/* Debrief Metrics */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-neutral-900/60 border border-neutral-800/80 p-3.5 rounded-2xl flex items-center gap-3">
            <Clock className="w-5 h-5 text-cyan-400 shrink-0" />
            <div className="flex flex-col">
              <span className="text-xs text-neutral-400">Infiltration Time</span>
              <span className="text-sm font-bold text-neutral-200 font-mono-numbers">
                {stats.missionTime.toFixed(1)}s
              </span>
            </div>
          </div>

          <div className="bg-neutral-900/60 border border-neutral-800/80 p-3.5 rounded-2xl flex items-center gap-3">
            <Eye className="w-5 h-5 text-amber-400 shrink-0" />
            <div className="flex flex-col">
              <span className="text-xs text-neutral-400">Suspicion Triggers</span>
              <span className="text-sm font-bold text-neutral-200 font-mono-numbers">
                {stats.detections}
              </span>
            </div>
          </div>

          <div className="bg-neutral-900/60 border border-neutral-800/80 p-3.5 rounded-2xl flex items-center gap-3">
            <Disc3 className="w-5 h-5 text-yellow-400 shrink-0" />
            <div className="flex flex-col">
              <span className="text-xs text-neutral-400">Decoys Deployed</span>
              <span className="text-sm font-bold text-neutral-200 font-mono-numbers">
                {stats.coinsUsed} / 3
              </span>
            </div>
          </div>

          <div className="bg-neutral-900/60 border border-neutral-800/80 p-3.5 rounded-2xl flex items-center gap-3">
            <Zap className="w-5 h-5 text-emerald-400 shrink-0" />
            <div className="flex flex-col">
              <span className="text-xs text-neutral-400">Power Grids Cut</span>
              <span className="text-sm font-bold text-neutral-200 font-mono-numbers">
                {stats.breakersCut}
              </span>
            </div>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex items-center gap-3 pt-2">
          <button
            onClick={() => {
              soundEngine.playUIClick();
              onMenu();
            }}
            className="flex-1 flex items-center justify-center gap-2 py-3 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700/80 text-neutral-300 font-medium rounded-xl transition-colors cursor-pointer text-sm"
          >
            <Home className="w-4 h-4" />
            <span>Mission Hub</span>
          </button>

          {onExit && (
            <button
              onClick={() => {
                soundEngine.playUIClick();
                onExit();
              }}
              className="flex-1 flex items-center justify-center gap-2 py-3 bg-neutral-900/90 hover:bg-neutral-800 border border-cyan-700/60 text-cyan-300 hover:text-cyan-200 font-medium rounded-xl transition-colors cursor-pointer text-sm"
            >
              <LogOut className="w-4 h-4 text-cyan-400" />
              <span>Quit to Hub</span>
            </button>
          )}

          <button
            onClick={() => {
              soundEngine.playUIClick();
              onRestart();
            }}
            className="flex items-center justify-center gap-2 px-4 py-3 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700/80 text-neutral-300 font-medium rounded-xl transition-colors cursor-pointer text-sm"
            title="Replay Current Mission"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {hasNextLevel ? (
            <button
              onClick={() => {
                soundEngine.playUIClick();
                onNextLevel();
              }}
              className="flex-1 flex items-center justify-center gap-2 py-3 bg-cyan-400 hover:bg-cyan-300 text-neutral-950 font-extrabold rounded-xl transition-all cursor-pointer text-sm shadow-[0_0_20px_rgba(6,182,212,0.4)] font-display"
            >
              <span>Next Sector</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={() => {
                soundEngine.playUIClick();
                onRestart();
              }}
              className="flex-1 flex items-center justify-center gap-2 py-3 bg-emerald-400 hover:bg-emerald-300 text-neutral-950 font-extrabold rounded-xl transition-all cursor-pointer text-sm shadow-[0_0_20px_rgba(16,185,129,0.4)] font-display"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Replay All</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
